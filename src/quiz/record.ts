/**
 * Builds the flat, spreadsheet-ready record for one submission (one quiz row,
 * eight answer rows, optional feedback row). Shared by the server
 * (api/submit.ts), the browser when posting straight to Google Sheets, and the
 * Excel workbook script, so every destination gets exactly the same columns.
 */
import { PERSONALITIES, PERSONALITY_IDS } from './personalities.js';
import { QUESTIONS } from './questions.js';
import { calculateResult, describePoints, findOption, type AnswerMap } from './scoring.js';
import { PLAN_MAX_LENGTH } from './feedback.js';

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

export function istNow() {
  const now = new Date();
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', ...o }).format(now);
  return {
    date: fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }), // 2026-12-12
    time: fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }), // 16:05:22
  };
}

export interface CleanSubmission {
  responseId: string;
  phase: 'quiz' | 'feedback';
  answers: AnswerMap;
  feedback: { reflection: string; intention: string; plan: string } | null;
  durationSec: number | null;
}

/* ------------------------------------------------- Excel-ready flow record */

const NAMES = Object.fromEntries(PERSONALITY_IDS.map((id) => [id, PERSONALITIES[id].name])) as Record<
  (typeof PERSONALITY_IDS)[number],
  string
>;

export function buildRecord(s: CleanSubmission, mode: 'live' | 'test' | 'mock') {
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

