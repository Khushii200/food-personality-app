import { useEffect, useState } from 'react';
import { Mascot } from '../mascots/Mascot';
import { PERSONALITY_IDS } from '../quiz/personalities';
import './Calculating.css';

const LINES = ['Counting rice grains…', 'Asking the dal for its opinion…', 'Weighing your plate (gently)…'];
const DURATION_MS = 2400;

/** Short suspense moment before the reveal. */
export function Calculating({ onDone }: { onDone: () => void }) {
  const [line, setLine] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(onDone, reduced ? 900 : DURATION_MS);
    const i = setInterval(() => setLine((l) => (l + 1) % LINES.length), 800);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, [onDone]);

  return (
    <main className="screen calc screen-enter" aria-busy="true">
      <div className="calc__row" aria-hidden="true">
        {PERSONALITY_IDS.map((id, i) => (
          <div key={id} className="calc__m" style={{ animationDelay: `${i * 0.12}s` }}>
            <Mascot id={id} pose="curious" decorative />
          </div>
        ))}
      </div>
      <h1 className="calc__title" role="status">Calculating your mess personality…</h1>
      <p className="calc__line" aria-hidden="true">{LINES[line]}</p>
      <div className="calc__dots" aria-hidden="true"><span /><span /><span /></div>
    </main>
  );
}
