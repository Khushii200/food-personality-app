/**
 * POST /api/submit: the ONLY place that talks to the Excel pipeline.
 *
 * Runs as a Vercel serverless function in production and as Vite middleware in
 * development (see vite.config.ts). The browser sends anonymous ids only; this
 * function:
 *   1. checks method, origin, size and shape of the request
 *   2. validates every answer id against the real question set
 *   3. RE-CALCULATES the personality + scores server-side (can't be faked)
 *   4. removes accidental personal info from the free-text answer
 *   5. ignores repeats of the same responseId + phase (duplicate protection;
 *      the Power Automate flow also checks the workbook)
 *   6. forwards a flat, Excel-ready record to Power Automate
 *   7. replies ok ONLY after Power Automate confirms (2xx)
 *
 * Environment variables (server-only, never VITE_-prefixed):
 *   DATA_MODE               live | test | mock
 *   POWER_AUTOMATE_URL      HTTP-trigger URL of the flow writing to the REAL workbook
 *   POWER_AUTOMATE_TEST_URL HTTP-trigger URL of the flow writing to the TEST workbook
 *   FLOW_SHARED_SECRET      optional; sent as header x-flow-key for the flow to check
 *   ALLOWED_ORIGIN          optional; e.g. https://mess-personality.vercel.app
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { PERSONALITIES, PERSONALITY_IDS } from '../src/quiz/personalities.js';
import { QUESTIONS } from '../src/quiz/questions.js';
import { calculateResult, describePoints, findOption, type AnswerMap } from '../src/quiz/scoring.js';
import { INTENTION_OPTIONS, PLAN_MAX_LENGTH, REFLECTION_OPTIONS } from '../src/quiz/feedback.js';

type Req = IncomingMessage & { body?: unknown };
type Mode = 'live' | 'test' | 'mock';

const MAX_BODY_BYTES = 8 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FLOW_TIMEOUT_MS = 28000;

/* ---------------------------------------------------------------- helpers */

class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function send(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req: Req): Promise<unknown> {
  // Vercel pre-parses JSON bodies; Vite dev middleware does not.
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return JSON.parse(req.body);
    return req.body;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'too_large', 'Request too large.');
    chunks.push(chunk as Buffer);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) throw new HttpError(400, 'invalid', 'Empty request.');
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid', 'Request is not valid JSON.');
  }
}

/** Strip control characters and anything that looks like contact details. */
export function cleanPlan(text: string): string {
  return text
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[removed]') // emails
    .replace(/\+?\d(?:[\s-]?\d){7,}/g, '[removed]') // phone-number-like digit runs
    .replace(/https?:\/\/\S+/gi, '[link removed]')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, PLAN_MAX_LENGTH);
}

function istNow() {
  const now = new Date();
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', ...o }).format(now);
  return {
    date: fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }), // 2026-12-12
    time: fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }), // 16:05:22
  };
}

/* ------------------------------------------------------------- validation */

export interface CleanSubmission {
  responseId: string;
  phase: 'quiz' | 'feedback';
  answers: AnswerMap;
  feedback: { reflection: string; intention: string; plan: string } | null;
  durationSec: number | null;
}

export function validate(input: unknown): CleanSubmission {
  const bad = (msg: string): never => {
    throw new HttpError(400, 'invalid', msg);
  };
  if (!input || typeof input !== 'object' || Array.isArray(input)) bad('Expected a JSON object.');
  const b = input as Record<string, unknown>;

  if (b.schemaVersion !== 1) bad('Unsupported schemaVersion.');
  if (typeof b.responseId !== 'string' || !UUID_RE.test(b.responseId)) bad('Invalid responseId.');
  if (b.phase !== 'quiz' && b.phase !== 'feedback') bad('Invalid phase.');
  if (!Array.isArray(b.answers) || b.answers.length !== QUESTIONS.length) bad('Answers must cover every question.');

  const answers: AnswerMap = {};
  for (const a of b.answers as unknown[]) {
    const { questionId, optionId } = (a ?? {}) as Record<string, unknown>;
    const q = QUESTIONS.find((x) => x.id === questionId);
    if (!q || typeof optionId !== 'string' || !findOption(q, optionId)) bad('Unknown question or answer.');
    if (answers[q!.id]) bad('Duplicate answer for a question.');
    answers[q!.id] = optionId as string;
  }

  let feedback: CleanSubmission['feedback'] = null;
  if (b.phase === 'feedback') {
    const f = (b.feedback ?? {}) as Record<string, unknown>;
    if (!REFLECTION_OPTIONS.includes(f.reflection as never)) bad('Invalid reflection answer.');
    if (!INTENTION_OPTIONS.includes(f.intention as never)) bad('Invalid intention answer.');
    if (f.plan !== undefined && typeof f.plan !== 'string') bad('Invalid plan.');
    feedback = {
      reflection: f.reflection as string,
      intention: f.intention as string,
      plan: cleanPlan((f.plan as string | undefined) ?? ''),
    };
  }

  const d = b.durationSec;
  const durationSec = typeof d === 'number' && Number.isFinite(d) && d >= 0 && d < 24 * 3600 ? Math.round(d) : null;

  return { responseId: (b.responseId as string).toLowerCase(), phase: b.phase as 'quiz' | 'feedback', answers, feedback, durationSec };
}

/* ------------------------------------------------- Excel-ready flow record */

const NAMES = Object.fromEntries(PERSONALITY_IDS.map((id) => [id, PERSONALITIES[id].name])) as Record<
  (typeof PERSONALITY_IDS)[number],
  string
>;

export function buildRecord(s: CleanSubmission, mode: Mode) {
  const { date, time } = istNow();
  const result = calculateResult(s.answers);
  const personalityResult = NAMES[result.personality];
  return {
    // which workbook/dataset this belongs to. Flows should refuse a mismatch.
    dataset: mode === 'live' ? 'LIVE' : 'TEST',
    phase: s.phase,
    responseId: s.responseId,
    submissionDate: date,
    submissionTime: time,
    quizCompleted: 'Yes',
    personalityResult,
    optimistScore: result.scores.optimist,
    foodCollectorScore: result.scores.foodCollector,
    copycatScore: result.scores.copycat,
    overestimatorScore: result.scores.overestimator,
    experimentalistScore: result.scores.experimentalist,
    feedbackSubmitted: s.phase === 'feedback' ? 'Yes' : 'No',
    quizDurationSec: s.durationSec,
    answers: QUESTIONS.map((q, i) => {
      const opt = findOption(q, s.answers[q.id])!;
      return {
        responseId: s.responseId,
        questionNumber: i + 1,
        questionText: q.text,
        selectedAnswer: opt.label,
        scoreMapping: describePoints(opt, NAMES),
      };
    }),
    feedback: s.feedback
      ? {
          responseId: s.responseId,
          reflection: s.feedback.reflection,
          intention: s.feedback.intention,
          plan: s.feedback.plan,
          feedbackDate: `${date} ${time}`,
          personalityResult,
        }
      : null,
  };
}

/* ------------------------------------------------------------- delivery */

// Best-effort, per-instance memory of what was already accepted. The flow's
// own "does this Response ID exist?" check is the authoritative guard.
const recentlyAccepted = new Map<string, number>();
function rememberAccepted(key: string) {
  recentlyAccepted.set(key, Date.now());
  if (recentlyAccepted.size > 2000) {
    const oldest = [...recentlyAccepted.entries()].sort((a, b) => a[1] - b[1]).slice(0, 500);
    for (const [k] of oldest) recentlyAccepted.delete(k);
  }
}

async function forwardToFlow(url: string, record: unknown) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FLOW_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.FLOW_SHARED_SECRET) headers['x-flow-key'] = process.env.FLOW_SHARED_SECRET;
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(record), signal: ctrl.signal });
    if (!r.ok) {
      const text = await r.text().catch(() => '');
      throw new HttpError(502, 'flow_failed', `Power Automate responded ${r.status}. ${text.slice(0, 200)}`);
    }
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(502, 'flow_unreachable', 'Could not reach Power Automate.');
  } finally {
    clearTimeout(t);
  }
}

async function writeMock(record: unknown) {
  // Local development only: append to a clearly-labelled TEST file.
  const { appendFile, mkdir } = await import('node:fs/promises');
  const path = await import('node:path');
  const dir = path.resolve(process.cwd(), 'dev-data');
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, 'test-submissions.jsonl'), JSON.stringify(record) + '\n', 'utf8');
}

function resolveMode(): { mode: Mode; url?: string } {
  const mode = (process.env.DATA_MODE ?? '').trim().toLowerCase();
  const onProductionHost = process.env.VERCEL_ENV === 'production';
  if (mode === 'live') {
    if (!process.env.POWER_AUTOMATE_URL) throw new HttpError(503, 'not_configured', 'POWER_AUTOMATE_URL is not set.');
    return { mode: 'live', url: process.env.POWER_AUTOMATE_URL };
  }
  if (mode === 'test') {
    if (!process.env.POWER_AUTOMATE_TEST_URL) throw new HttpError(503, 'not_configured', 'POWER_AUTOMATE_TEST_URL is not set.');
    return { mode: 'test', url: process.env.POWER_AUTOMATE_TEST_URL };
  }
  if (mode === 'mock' && !onProductionHost && !process.env.VERCEL) return { mode: 'mock' };
  // Unset / unknown mode, or "mock" on a real server: refuse rather than pretend.
  throw new HttpError(503, 'not_configured', 'Response collection is not configured on this server (set DATA_MODE).');
}

/* ---------------------------------------------------------------- handler */

export default async function handler(req: Req, res: ServerResponse) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      throw new HttpError(405, 'method', 'Use POST.');
    }
    const allowed = process.env.ALLOWED_ORIGIN?.trim();
    const origin = req.headers.origin;
    if (allowed && origin && origin !== allowed) throw new HttpError(403, 'origin', 'Origin not allowed.');
    const len = Number(req.headers['content-length'] ?? 0);
    if (len > MAX_BODY_BYTES) throw new HttpError(413, 'too_large', 'Request too large.');

    const submission = validate(await readBody(req));
    const { mode, url } = resolveMode();

    const key = `${mode}:${submission.responseId}:${submission.phase}`;
    if (recentlyAccepted.has(key)) return send(res, 200, { ok: true, mode, duplicate: true });

    const record = buildRecord(submission, mode);
    if (mode === 'mock') await writeMock(record);
    else await forwardToFlow(url!, record);

    rememberAccepted(key);
    return send(res, 200, { ok: true, mode });
  } catch (e) {
    if (e instanceof HttpError) {
      if (e.status >= 500) console.error('[submit]', e.code, e.message);
      // never leak internal details (URLs etc.) to the browser
      const publicMessage = e.status >= 500 && e.code !== 'not_configured' ? 'Could not save your response right now.' : e.message;
      return send(res, e.status, { ok: false, error: e.code, message: publicMessage });
    }
    console.error('[submit] unexpected', e);
    return send(res, 500, { ok: false, error: 'server', message: 'Unexpected server error.' });
  }
}
