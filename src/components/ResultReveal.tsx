import { useEffect, useRef, useState } from 'react';
import { Mascot } from '../mascots/Mascot';
import type { Personality } from '../quiz/personalities';
import { shareResult } from '../data/shareCard';
import { PersonalityCard } from './PersonalityCard';
import './ResultReveal.css';

interface Props {
  personality: Personality;
  onContinue: () => void;
  onRetake: () => void;
}

export function ResultReveal({ personality, onContinue, onRetake }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [shareState, setShareState] = useState<'idle' | 'working' | 'done' | 'error'>('idle');

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  async function handleShare() {
    const svg = stageRef.current?.querySelector('svg');
    if (!svg) return;
    setShareState('working');
    try {
      const r = await shareResult(personality, svg);
      setShareState(r === 'cancelled' ? 'idle' : 'done');
    } catch {
      setShareState('error');
    }
  }

  // "The Optimist" -> "the Optimist"
  const shortName = personality.name.replace(/^The /, 'the ');

  return (
    <main className="screen result screen-enter">
      <p className="eyebrow result__eyebrow">Your mess personality is…</p>

      <div className="result__stage" ref={stageRef}>
        <div className="result__burst" aria-hidden="true" />
        <div className="result__sparkles" aria-hidden="true">
          <span>✦</span><span>✦</span><span>●</span><span>✦</span><span>●</span>
        </div>
        <Mascot id={personality.id} pose="main" motion="pop" className="result__mascot" />
      </div>

      <h1 className="result__name" ref={headingRef} tabIndex={-1}>
        <span className="result__youre">You're</span> {shortName}!
      </h1>
      <p className="result__tagline">
        <span>{personality.tagline}</span>
      </p>

      <PersonalityCard personality={personality} />

      <div className="result__actions">
        <button type="button" className="btn btn--primary btn--block" onClick={onContinue}>
          Continue
        </button>
        <div className="result__secondary">
          <button type="button" className="btn btn--ghost btn--small" onClick={onRetake}>
            Retake quiz
          </button>
          <button type="button" className="btn btn--accent btn--small" onClick={handleShare} disabled={shareState === 'working'}>
            {shareState === 'working' ? 'Making your card…' : 'Share my result'}
          </button>
        </div>
        <p className="result__share-status" aria-live="polite">
          {shareState === 'done' && 'Your result card is ready!'}
          {shareState === 'error' && "Sorry, couldn't create the card on this browser."}
        </p>
      </div>
    </main>
  );
}
