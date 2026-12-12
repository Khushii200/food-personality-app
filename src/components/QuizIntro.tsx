import { Mascot } from '../mascots/Mascot';
import { QUESTION_COUNT } from '../quiz/questions';
import './QuizIntro.css';

export function QuizIntro({ onBegin, onBack }: { onBegin: () => void; onBack: () => void }) {
  return (
    <main className="screen intro screen-enter">
      <div className="intro__mascot">
        <Mascot id="overestimator" pose="thinking" motion="bob" label="A mascot deep in thought" />
      </div>
      <div className="card intro__card">
        <p className="eyebrow">Before we start</p>
        <h1 className="intro__title">Think about your usual mess meal</h1>
        <p className="intro__text">
          Answer a few questions about how you usually approach your meals. Be honest. There are no wrong answers!
        </p>
        <ul className="intro__list">
          <li><span aria-hidden="true">🍽️</span> {QUESTION_COUNT} quick questions</li>
          <li><span aria-hidden="true">👈</span> You can go back and change answers</li>
          <li><span aria-hidden="true">🔒</span> Totally anonymous</li>
        </ul>
        <button type="button" className="btn btn--primary btn--block" onClick={onBegin}>
          Start the quiz
        </button>
        <button type="button" className="link-btn intro__back" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}
