import { Mascot } from '../mascots/Mascot';
import { FoodConfetti } from './FoodConfetti';
import './LandingPage.css';

export function LandingPage({ onStart }: { onStart: () => void }) {
  return (
    <main className="screen landing screen-enter">
      <FoodConfetti />

      <div className="landing__crew" aria-label="The five mess personalities: the Optimist, the Food Collector, the Copycat, the Overestimator and the Experimentalist" role="img">
        <div className="landing__m landing__m--1"><Mascot id="foodCollector" pose="happy" motion="bob" delay={0.4} decorative /></div>
        <div className="landing__m landing__m--2"><Mascot id="copycat" pose="main" motion="bob" delay={0.9} decorative /></div>
        <div className="landing__m landing__m--3"><Mascot id="optimist" pose="main" motion="bob" delay={0} decorative /></div>
        <div className="landing__m landing__m--4"><Mascot id="experimentalist" pose="main" motion="bob" delay={1.3} decorative /></div>
        <div className="landing__m landing__m--5"><Mascot id="overestimator" pose="main" motion="bob" delay={0.7} decorative /></div>
      </div>

      <div className="landing__copy">
        <p className="eyebrow">A tiny FLAME mess quiz</p>
        <h1 className="landing__title">
          Which <span className="landing__hl">mess personality</span> are you?
        </h1>
        <p className="landing__lede">
          Your plate says more about you than you think. Take this tiny quiz to discover your food-taking personality.
        </p>

        <button type="button" className="btn btn--primary btn--block landing__cta" onClick={onStart}>
          Let's find out
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
            <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <ul className="landing__facts">
          <li className="chip"><span aria-hidden="true">⏱️</span> Takes about 1–2 minutes</li>
          <li className="chip"><span aria-hidden="true">🙅</span> No right or wrong answers</li>
          <li className="chip"><span aria-hidden="true">✨</span> Just a little self-discovery</li>
        </ul>
      </div>

      <footer className="landing__foot">
        Anonymous. No names, no logins. A Behaviour Design project at FLAME University.
      </footer>
    </main>
  );
}
