/**
 * EXCEL INTEGRATION (browser side)
 * --------------------------------
 * The browser never talks to Microsoft directly and holds no secrets. It sends
 * a small, anonymous payload to our own endpoint (/api/submit), which
 * validates it, recalculates the result and forwards it to Power Automate →
 * Excel. See api/submit.ts and docs/EXCEL_SETUP.md.
 *
 * Two submissions per student, sharing one responseId:
 *   phase "quiz"     – sent when the result is revealed (so the quiz is
 *                      recorded even if they skip the feedback)
 *   phase "feedback" – sent when they press SUBMIT MY RESPONSE. It repeats the
 *                      quiz answers so the record is complete even if the
 *                      first call was lost.
 *
 * Reliability:
 *   - automatic retries with backoff for network errors / 5xx
 *   - if the quiz-phase call still fails it goes into a small retry queue
 *     ("outbox") in localStorage and is re-sent on the next visit / when the
 *     phone comes back online. The outbox is ONLY a delivery queue. It is
 *     never treated as the data store and never shown as "saved".
 *   - the server + Power Automate flow ignore repeats of the same responseId,
 *     so retries can't create duplicate rows.
 */

import type { AnswerMap } from '../quiz/scoring';
import { buildRecord, cleanPlan } from '../quiz/record';
import type { Intention, Reflection } from '../quiz/feedback';

export interface FeedbackAnswers {
  reflection: Reflection;
  intention: Intention;
  plan: string;
}

export interface SubmissionPayload {
  schemaVersion: 1;
  responseId: string;
  phase: 'quiz' | 'feedback';
  answers: { questionId: string; optionId: string }[];
  feedback?: FeedbackAnswers;
  /** seconds spent on the quiz (no timestamps that could fingerprint a person) */
  durationSec?: number;
}

export type SubmitResult =
  | { ok: true; mode: 'live' | 'test' | 'mock'; duplicate?: boolean }
  | { ok: false; reason: 'network' | 'not_configured' | 'rejected' | 'server'; message: string };

/**
 * Where submissions go. Default: our own /api/submit (Vercel / `npm run dev`).
 * On static hosting with no server (GitHub Pages) the build sets
 * VITE_SUBMIT_URL="" (none) and the app honestly reports "not switched on".
 */
const ENDPOINT: string | null =
  import.meta.env.VITE_SUBMIT_URL !== undefined ? import.meta.env.VITE_SUBMIT_URL || null : '/api/submit';
/**
 * A Google Apps Script web app (free Google Sheets collection, used on GitHub
 * Pages). There is no server of ours in between, so the browser builds the
 * finished sheet rows itself; the script re-validates and de-duplicates them.
 */
const DIRECT_TO_SHEET = !!ENDPOINT && /^https:\/\/script\.google(usercontent)?\.com\//.test(ENDPOINT);
const OUTBOX_KEY = 'messPersonality.outbox.v1';
const SENT_KEY = 'messPersonality.sent.v1';
const TIMEOUT_MS = 35000; // the Excel flow can take 10–25 s when busy

export function newResponseId(): string {
  const c = globalThis.crypto as Crypto & { randomUUID?: () => string };
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  // fallback for older mobile browsers / non-secure contexts
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function buildPayload(
  responseId: string,
  phase: SubmissionPayload['phase'],
  answers: AnswerMap,
  feedback?: FeedbackAnswers,
  durationSec?: number,
): SubmissionPayload {
  return {
    schemaVersion: 1,
    responseId,
    phase,
    answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId })),
    ...(feedback ? { feedback } : {}),
    ...(durationSec !== undefined ? { durationSec: Math.max(0, Math.round(durationSec)) } : {}),
  };
}

/* ---------- tiny localStorage helpers (fail-safe in private mode) ---------- */

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full / disabled: nothing else to do */
  }
}

const sentKey = (p: SubmissionPayload) => `${p.responseId}:${p.phase}`;
function alreadySent(p: SubmissionPayload) {
  return readJSON<string[]>(SENT_KEY, []).includes(sentKey(p));
}
function markSent(p: SubmissionPayload) {
  const list = readJSON<string[]>(SENT_KEY, []);
  list.push(sentKey(p));
  writeJSON(SENT_KEY, list.slice(-50));
  // a delivered payload no longer needs to wait in the outbox
  writeJSON(
    OUTBOX_KEY,
    readJSON<SubmissionPayload[]>(OUTBOX_KEY, []).filter((q) => sentKey(q) !== sentKey(p)),
  );
}
function enqueue(p: SubmissionPayload) {
  const box = readJSON<SubmissionPayload[]>(OUTBOX_KEY, []).filter((q) => sentKey(q) !== sentKey(p));
  box.push(p);
  writeJSON(OUTBOX_KEY, box.slice(-10));
}

/* ---------- network ---------- */

function toSheetRecord(p: SubmissionPayload) {
  const answers: AnswerMap = Object.fromEntries(p.answers.map((a) => [a.questionId, a.optionId]));
  return buildRecord(
    {
      responseId: p.responseId,
      phase: p.phase,
      answers,
      feedback: p.feedback ? { ...p.feedback, plan: cleanPlan(p.feedback.plan) } : null,
      durationSec: p.durationSec ?? null,
    },
    'live', // the Apps Script decides LIVE vs TEST from its own settings
  );
}

async function postOnce(payload: SubmissionPayload): Promise<SubmitResult> {
  if (!ENDPOINT) {
    return { ok: false, reason: 'not_configured', message: 'Response collection is not switched on for this site yet.' };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      // text/plain keeps this a "simple" request: Apps Script can't answer CORS preflights
      headers: { 'Content-Type': DIRECT_TO_SHEET ? 'text/plain;charset=utf-8' : 'application/json' },
      body: JSON.stringify(DIRECT_TO_SHEET ? toSheetRecord(payload) : payload),
      signal: ctrl.signal,
      keepalive: !DIRECT_TO_SHEET,
    });
    let body: { ok?: boolean; mode?: 'live' | 'test' | 'mock'; duplicate?: boolean; error?: string; message?: string } = {};
    try {
      body = await res.json();
    } catch {
      /* non-JSON response */
    }
    if (res.ok && body.ok === true && body.mode) {
      return { ok: true, mode: body.mode, duplicate: body.duplicate };
    }
    if (DIRECT_TO_SHEET && body.ok === false) {
      // Apps Script always answers HTTP 200; the verdict is in the body
      return body.error === 'invalid'
        ? { ok: false, reason: 'rejected', message: body.message ?? 'The response was not accepted.' }
        : { ok: false, reason: 'server', message: body.message ?? 'The sheet could not save the response.' };
    }
    if (res.status === 503 && body.error === 'not_configured') {
      return { ok: false, reason: 'not_configured', message: body.message ?? 'Response collection is not switched on yet.' };
    }
    if (res.status >= 400 && res.status < 500) {
      return { ok: false, reason: 'rejected', message: body.message ?? 'The response was not accepted.' };
    }
    return { ok: false, reason: 'server', message: body.message ?? `Server error (${res.status}).` };
  } catch {
    return { ok: false, reason: 'network', message: 'Could not reach the server. Check your connection.' };
  } finally {
    clearTimeout(timer);
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sends with up to 2 attempts for transient failures. Never fakes success. */
export async function submitResponse(payload: SubmissionPayload): Promise<SubmitResult> {
  let result: SubmitResult = { ok: false, reason: 'network', message: '' };
  for (let attempt = 0; attempt < 2; attempt++) {
    result = await postOnce(payload);
    if (result.ok) {
      markSent(payload);
      return result;
    }
    if (result.reason === 'rejected' || result.reason === 'not_configured') break;
    await wait(600 * 2 ** attempt);
  }
  return result;
}

/** Quiz-phase: fire-and-forget, queued for later if it can't be delivered now. */
export async function submitInBackground(payload: SubmissionPayload): Promise<SubmitResult | null> {
  if (alreadySent(payload)) return null;
  const result = await submitResponse(payload);
  if (!result.ok && result.reason !== 'rejected' && result.reason !== 'not_configured') enqueue(payload);
  return result;
}

/** Re-send anything left in the outbox (called on load and when back online). */
export async function flushOutbox(): Promise<void> {
  const box = readJSON<SubmissionPayload[]>(OUTBOX_KEY, []);
  for (const p of box) {
    if (alreadySent(p)) {
      markSent(p);
      continue;
    }
    const r = await postOnce(p);
    if (r.ok || r.reason === 'rejected' || r.reason === 'not_configured') markSent(p);
  }
}
