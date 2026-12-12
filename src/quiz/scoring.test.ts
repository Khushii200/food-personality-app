import { describe, expect, it } from 'vitest';
import { PERSONALITY_IDS, type PersonalityId } from './personalities';
import { QUESTIONS } from './questions';
import { calculateResult, isComplete, type AnswerMap } from './scoring';

/** Pick, for every question, the option that gives `target` the most points. */
function bestAnswersFor(target: PersonalityId): AnswerMap {
  const map: AnswerMap = {};
  for (const q of QUESTIONS) {
    const best = [...q.options].sort((a, b) => (b.points[target] ?? 0) - (a.points[target] ?? 0))[0];
    map[q.id] = best.id;
  }
  return map;
}

describe('question set', () => {
  it('has 6–8 questions with exactly 4 options each and unique ids', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(6);
    expect(QUESTIONS.length).toBeLessThanOrEqual(8);
    const ids = new Set<string>();
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      for (const o of q.options) {
        expect(ids.has(o.id)).toBe(false);
        ids.add(o.id);
        // every answer maps to at least one personality
        expect(Object.values(o.points).some((v) => (v ?? 0) > 0)).toBe(true);
      }
    }
  });
});

describe('scoring engine', () => {
  it.each(PERSONALITY_IDS)('%s is achievable', (id) => {
    const r = calculateResult(bestAnswersFor(id));
    expect(r.personality).toBe(id);
  });

  it('refuses to score an incomplete quiz', () => {
    expect(isComplete({ q1: 'q1a' })).toBe(false);
    expect(() => calculateResult({ q1: 'q1a' })).toThrow();
  });

  it('is deterministic for the same answers', () => {
    const answers = bestAnswersFor('copycat');
    expect(calculateResult(answers)).toEqual(calculateResult(answers));
  });

  it('breaks a total-score tie with most recent leaning', () => {
    // Build an exact three-way tie:
    const answers: AnswerMap = {
      q1: 'q1c', // copycat 2
      q2: 'q2a', // copycat 2
      q3: 'q3d', // experimentalist 2
      q4: 'q4a', // experimentalist 2
      q5: 'q5a', // optimist 2
      q6: 'q6b', // overestimator 2
      q7: 'q7c', // foodCollector 2
      q8: 'q8a', // overestimator 2
    };
    // copycat 4, experimentalist 4, overestimator 4 -> all have 2 primary picks
    // most recent separating answer is q8 (overestimator)
    const r = calculateResult(answers);
    expect(r.scores.copycat).toBe(4);
    expect(r.scores.experimentalist).toBe(4);
    expect(r.scores.overestimator).toBe(4);
    expect(r.personality).toBe('overestimator');
    expect(r.decidedBy).toBe('most-recent');
  });

  it('every combination of answers yields a result; reports distribution', () => {
    const counts: Record<string, number> = {};
    const decided: Record<string, number> = {};
    const total = 4 ** QUESTIONS.length;
    for (let n = 0; n < total; n++) {
      const answers: AnswerMap = {};
      let k = n;
      for (const q of QUESTIONS) {
        answers[q.id] = q.options[k % 4].id;
        k = Math.floor(k / 4);
      }
      const r = calculateResult(answers);
      counts[r.personality] = (counts[r.personality] ?? 0) + 1;
      decided[r.decidedBy] = (decided[r.decidedBy] ?? 0) + 1;
    }
    const pct = Object.fromEntries(
      Object.entries(counts).map(([k, v]) => [k, `${((v / total) * 100).toFixed(1)}%`]),
    );
    console.log('Result share across all', total, 'answer combinations:', pct);
    console.log('Decided by:', decided);
    expect(decided['fixed-order'] ?? 0).toBe(0);
    for (const id of PERSONALITY_IDS) expect(counts[id]).toBeGreaterThan(total * 0.1);
  });
});
