/**
 * QUIZ ENGINE: the app's state machine.
 *   landing → intro → quiz (Q1…Q8) → calculating → result → feedback → thanks
 * Progress is kept in sessionStorage so an accidental refresh mid-quiz on a
 * phone doesn't throw away the student's answers. Nothing here is research data.
 */
import { useCallback, useEffect, useReducer } from 'react';
import { QUESTIONS } from './questions';
import { calculateResult, isComplete, type AnswerMap, type ScoreResult } from './scoring';
import { newResponseId } from '../data/submission';

export type Stage = 'landing' | 'intro' | 'quiz' | 'calculating' | 'result' | 'feedback' | 'thanks';

export interface QuizState {
  stage: Stage;
  index: number;
  /** 1 = moving forward, -1 = moving back (for slide direction) */
  direction: 1 | -1;
  answers: AnswerMap;
  responseId: string | null;
  result: ScoreResult | null;
  startedAt: number | null;
  durationSec: number | null;
  feedbackSubmitted: boolean;
}

type Action =
  | { type: 'go'; stage: Stage }
  | { type: 'begin' }
  | { type: 'select'; questionId: string; optionId: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reveal' }
  | { type: 'feedbackDone'; submitted: boolean }
  | { type: 'retake' };

const STORAGE_KEY = 'messPersonality.session.v1';

const initial: QuizState = {
  stage: 'landing',
  index: 0,
  direction: 1,
  answers: {},
  responseId: null,
  result: null,
  startedAt: null,
  durationSec: null,
  feedbackSubmitted: false,
};

function reducer(state: QuizState, action: Action): QuizState {
  switch (action.type) {
    case 'go':
      return { ...state, stage: action.stage };
    case 'begin':
      return {
        ...initial,
        stage: 'quiz',
        responseId: newResponseId(),
        startedAt: Date.now(),
      };
    case 'select':
      return { ...state, answers: { ...state.answers, [action.questionId]: action.optionId } };
    case 'next': {
      const q = QUESTIONS[state.index];
      if (!state.answers[q.id]) return state; // can't skip a question
      if (state.index < QUESTIONS.length - 1) return { ...state, index: state.index + 1, direction: 1 };
      if (!isComplete(state.answers)) return state;
      return {
        ...state,
        stage: 'calculating',
        durationSec: state.startedAt ? (Date.now() - state.startedAt) / 1000 : null,
      };
    }
    case 'back':
      if (state.index === 0) return { ...state, stage: 'intro' };
      return { ...state, index: state.index - 1, direction: -1 };
    case 'reveal':
      return { ...state, stage: 'result', result: calculateResult(state.answers) };
    case 'feedbackDone':
      return { ...state, stage: 'thanks', feedbackSubmitted: action.submitted };
    case 'retake':
      return { ...initial, stage: 'intro' };
  }
}

function load(): QuizState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const saved = JSON.parse(raw) as QuizState;
    // never resume onto the transient "calculating" screen
    if (saved.stage === 'calculating') return { ...saved, stage: 'result', result: calculateResult(saved.answers) };
    if (saved.stage === 'quiz' && (saved.index < 0 || saved.index >= QUESTIONS.length)) return initial;
    return saved;
  } catch {
    return initial;
  }
}

export function useQuizEngine() {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  // scroll to top on every screen / question change (mobile friendliness)
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [state.stage, state.index]);

  return {
    state,
    question: QUESTIONS[state.index],
    total: QUESTIONS.length,
    go: useCallback((stage: Stage) => dispatch({ type: 'go', stage }), []),
    begin: useCallback(() => dispatch({ type: 'begin' }), []),
    select: useCallback((questionId: string, optionId: string) => dispatch({ type: 'select', questionId, optionId }), []),
    next: useCallback(() => dispatch({ type: 'next' }), []),
    back: useCallback(() => dispatch({ type: 'back' }), []),
    reveal: useCallback(() => dispatch({ type: 'reveal' }), []),
    finishFeedback: useCallback((submitted: boolean) => dispatch({ type: 'feedbackDone', submitted }), []),
    retake: useCallback(() => dispatch({ type: 'retake' }), []),
  };
}
