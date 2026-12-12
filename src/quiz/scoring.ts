/**
 * SCORING ENGINE
 * --------------
 * Pure functions, no UI. Used by the website AND re-run on the server
 * (api/submit.ts) so the stored result can't be tampered with from the browser.
 *
 * How a result is chosen:
 *  1. Add up every selected option's `points` (see questions.ts) per personality.
 *  2. The highest total wins.
 *  3. Ties are broken consistently and fairly:
 *     a) Most "strong signals": the personality that was the 2-point (primary)
 *        pick in more questions wins. It was chosen as the main behaviour more often.
 *     b) Still tied: the personality the student leaned toward MOST RECENTLY
 *        (walking backwards from the last question to the first, the first
 *        answer that gives a tied personality more points than the other tied
 *        ones decides). Later questions describe the end of the meal / overall
 *        habits, and this rule does not systematically favour any type.
 *     c) Theoretical final fallback: the order in PERSONALITY_IDS. With the
 *        current question set this is unreachable, but it keeps the function total.
 *  The result always comes from the full set of answers, never one answer alone.
 */

import { PERSONALITY_IDS, type PersonalityId } from './personalities.js';
import { QUESTIONS, type AnswerOption, type Question } from './questions.js';

export type Scores = Record<PersonalityId, number>;

/** questionId -> selected optionId */
export type AnswerMap = Record<string, string>;

export interface ScoreResult {
  personality: PersonalityId;
  scores: Scores;
  /** How many questions each personality was the primary (highest-points) signal for */
  primaryCounts: Scores;
  /** Which rule decided the result (useful for testing / analysis) */
  decidedBy: 'highest-score' | 'primary-picks' | 'most-recent' | 'fixed-order';
}

export function emptyScores(): Scores {
  return { optimist: 0, foodCollector: 0, copycat: 0, overestimator: 0, experimentalist: 0 };
}

export function findOption(question: Question, optionId: string): AnswerOption | undefined {
  return question.options.find((o) => o.id === optionId);
}

/** True when every question has a valid selected option. */
export function isComplete(answers: AnswerMap, questions: Question[] = QUESTIONS): boolean {
  return questions.every((q) => !!answers[q.id] && !!findOption(q, answers[q.id]));
}

/** Human-readable score mapping for an option, e.g. "Optimist +2, Overestimator +1" */
export function describePoints(option: AnswerOption, names: Record<PersonalityId, string>): string {
  return Object.entries(option.points)
    .filter(([, v]) => (v ?? 0) > 0)
    .map(([id, v]) => `${names[id as PersonalityId]} +${v}`)
    .join(', ');
}

/** Returns the personality ids with the highest value among `candidates`. */
function leaders(values: Scores, candidates: readonly PersonalityId[]): PersonalityId[] {
  const max = Math.max(...candidates.map((id) => values[id]));
  return candidates.filter((id) => values[id] === max);
}

export function calculateResult(answers: AnswerMap, questions: Question[] = QUESTIONS): ScoreResult {
  if (!isComplete(answers, questions)) {
    throw new Error('Cannot score an incomplete quiz');
  }

  const scores = emptyScores();
  const primaryCounts = emptyScores();
  const selected: AnswerOption[] = [];

  for (const q of questions) {
    const option = findOption(q, answers[q.id])!;
    selected.push(option);
    let topPoints = 0;
    for (const id of PERSONALITY_IDS) {
      const p = option.points[id] ?? 0;
      scores[id] += p;
      topPoints = Math.max(topPoints, p);
    }
    // The personality (or personalities) this option most strongly signals.
    for (const id of PERSONALITY_IDS) {
      if (topPoints > 0 && (option.points[id] ?? 0) === topPoints) primaryCounts[id] += 1;
    }
  }

  // 1. Highest total score
  let tied = leaders(scores, PERSONALITY_IDS);
  if (tied.length === 1) return { personality: tied[0], scores, primaryCounts, decidedBy: 'highest-score' };

  // 2a. Most primary picks
  tied = leaders(primaryCounts, tied);
  if (tied.length === 1) return { personality: tied[0], scores, primaryCounts, decidedBy: 'primary-picks' };

  // 2b. Most recent answer that separates the tied personalities
  for (let i = selected.length - 1; i >= 0; i--) {
    const pts = emptyScores();
    for (const id of tied) pts[id] = selected[i].points[id] ?? 0;
    const best = leaders(pts, tied);
    if (best.length === 1 && pts[best[0]] > 0) {
      return { personality: best[0], scores, primaryCounts, decidedBy: 'most-recent' };
    }
  }

  // 2c. Fixed order fallback (unreachable with the current questions)
  return { personality: tied[0], scores, primaryCounts, decidedBy: 'fixed-order' };
}
