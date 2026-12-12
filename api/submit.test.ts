import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Readable } from 'node:stream';
import type { ServerResponse } from 'node:http';
import handler, { cleanPlan, validate } from './submit';
import { QUESTIONS } from '../src/quiz/questions';

const ID = '3f1c2a4b-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const answers = QUESTIONS.map((q) => ({ questionId: q.id, optionId: q.options[0].id }));
const quizBody = { schemaVersion: 1, responseId: ID, phase: 'quiz', answers };
const fbBody = {
  ...quizBody,
  phase: 'feedback',
  feedback: { reflection: 'A little.', intention: "Maybe, I'll try.", plan: 'Smaller rice. Call me 98765 43210' },
};

function call(body: unknown, method = 'POST') {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { method, headers: {} as Record<string, string> });
  let status = 0;
  let payload = '';
  const res = {
    statusCode: 200,
    setHeader: () => {},
    end(this: { statusCode: number }, s: string) {
      status = this.statusCode;
      payload = s;
    },
  } as unknown as ServerResponse;
  return (handler(req as never, res) as Promise<void>).then(() => ({ status, json: JSON.parse(payload) }));
}

const env = { ...process.env };
beforeEach(() => {
  process.env = { ...env, DATA_MODE: 'live', POWER_AUTOMATE_URL: 'https://flow.example/hook' };
});
afterEach(() => {
  process.env = env;
  vi.unstubAllGlobals();
});

describe('validation', () => {
  it('accepts a complete quiz', () => {
    expect(validate(quizBody).answers.q1).toBe('q1a');
  });
  it.each([
    ['bad id', { ...quizBody, responseId: 'abc' }],
    ['missing answer', { ...quizBody, answers: answers.slice(1) }],
    ['unknown option', { ...quizBody, answers: [{ questionId: 'q1', optionId: 'q9z' }, ...answers.slice(1)] }],
    ['bad reflection', { ...fbBody, feedback: { ...fbBody.feedback, reflection: 'Sure' } }],
    ['wrong schema', { ...quizBody, schemaVersion: 2 }],
  ])('rejects %s', (_n, body) => {
    expect(() => validate(body)).toThrow();
  });
  it('scrubs contact details from free text', () => {
    expect(cleanPlan('mail me a@b.co or +91 98765 43210 https://x.y')).toBe('mail me [removed] or [removed] [link removed]');
  });
});

describe('handler', () => {
  it('forwards a recalculated, Excel-ready record and only then reports ok', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"status":"stored"}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const r = await call({ ...fbBody, responseId: '11111111-2222-4333-8444-555555555555' });
    expect(r).toEqual({ status: 200, json: { ok: true, mode: 'live' } });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.dataset).toBe('LIVE');
    expect(sent.personalityResult).toMatch(/^The /);
    expect(sent.answers).toHaveLength(QUESTIONS.length);
    expect(sent.feedback.plan).toBe('Smaller rice. Call me [removed]');
    expect(sent.feedbackSubmitted).toBe('Yes');
  });

  it('ignores a duplicate of an accepted submission', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const body = { ...quizBody, responseId: '21111111-2222-4333-8444-555555555555' };
    await call(body);
    const second = await call(body);
    expect(second.json.duplicate).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports failure (never success) when Power Automate fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('boom', { status: 500 })));
    const r = await call({ ...quizBody, responseId: '31111111-2222-4333-8444-555555555555' });
    expect(r.status).toBe(502);
    expect(r.json.ok).toBe(false);
    expect(JSON.stringify(r.json)).not.toContain('flow.example'); // no secret URL leak
  });

  it('refuses when not configured instead of pretending', async () => {
    process.env = { ...env, DATA_MODE: 'live', POWER_AUTOMATE_URL: '' };
    const r = await call(quizBody);
    expect(r.status).toBe(503);
    expect(r.json.error).toBe('not_configured');
  });

  it('never uses mock storage on a deployed server', async () => {
    process.env = { ...env, DATA_MODE: 'mock', VERCEL: '1', VERCEL_ENV: 'production' };
    const r = await call(quizBody);
    expect(r.status).toBe(503);
  });

  it('routes test mode to the TEST flow, labelled TEST', async () => {
    process.env = { ...env, DATA_MODE: 'test', POWER_AUTOMATE_TEST_URL: 'https://flow.example/test' };
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const r = await call({ ...quizBody, responseId: '41111111-2222-4333-8444-555555555555' });
    expect(r.json.mode).toBe('test');
    expect(fetchMock.mock.calls[0][0]).toBe('https://flow.example/test');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).dataset).toBe('TEST');
  });

  it('rejects GET', async () => {
    const r = await call(quizBody, 'GET');
    expect(r.status).toBe(405);
  });
});
