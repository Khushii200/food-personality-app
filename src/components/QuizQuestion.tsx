import { useEffect, useRef } from 'react';
import { Mascot } from '../mascots/Mascot';
import { PERSONALITY_IDS } from '../quiz/personalities';
import type { Question } from '../quiz/questions';
import { AnswerOption } from './AnswerOption';
import { ProgressBar } from './ProgressBar';
import './QuizQuestion.css';

interface Props {
  question: Question;
  index: number;
  total: number;
  selected: string | undefined;
  direction: 1 | -1;
  onSelect: (optionId: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizQuestion({ question, index, total, selected, direction, onSelect, onNext, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isLast = index === total - 1;
  // A different family member keeps you company on each question. They rotate,
  // so the helper never hints at a result.
  const buddy = PERSONALITY_IDS[index % PERSONALITY_IDS.length];

  // move focus to the new question for keyboard + screen-reader users
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [index]);

  return (
    <main className="screen quiz">
      <header className="quiz__top">
        <button type="button" className="quiz__back" onClick={onBack} aria-label={index === 0 ? 'Back to intro' : 'Previous question'}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
        <span className="quiz__count">
          Question <strong>{index + 1}</strong> of {total}
        </span>
      </header>
      <ProgressBar current={index + 1} total={total} />

      <form
        key={question.id}
        className={`quiz__card card ${direction === 1 ? 'slide-from-right' : 'slide-from-left'}`}
        onSubmit={(e) => {
          e.preventDefault();
          if (selected) onNext();
        }}
      >
        <div className="quiz__buddy" aria-hidden="true">
          <Mascot id={buddy} pose={selected ? 'happy' : 'curious'} motion={selected ? 'wiggle' : 'bob'} key={selected ?? 'none'} decorative />
        </div>
        <p className="quiz__scene">{question.scene}</p>
        <fieldset className="quiz__fieldset">
          <legend>
            <h1 className="quiz__question" ref={headingRef} tabIndex={-1}>
              {question.text}
            </h1>
          </legend>
          <div className="quiz__options">
            {question.options.map((o, i) => (
              <AnswerOption
                key={o.id}
                option={o}
                name={question.id}
                letter={LETTERS[i]}
                checked={selected === o.id}
                onSelect={() => onSelect(o.id)}
              />
            ))}
          </div>
        </fieldset>

        <div className="quiz__actions">
          <button type="submit" className="btn btn--primary btn--block" disabled={!selected} aria-describedby={!selected ? 'pick-hint' : undefined}>
            {isLast ? 'See my result' : 'Next'}
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
              <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p id="pick-hint" className={`quiz__hint ${selected ? 'is-hidden' : ''}`} aria-live="polite">
            {selected ? 'Nice pick!' : 'Pick the answer that sounds most like you'}
          </p>
        </div>
      </form>
    </main>
  );
}
