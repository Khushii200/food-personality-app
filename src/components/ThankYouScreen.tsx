import { useEffect, useRef, useState } from 'react';
import { Mascot } from '../mascots/Mascot';
import type { Personality } from '../quiz/personalities';
import './ThankYouScreen.css';

interface Props {
  personality: Personality;
  feedbackSubmitted: boolean;
  onRetake: () => void;
}

export function ThankYouScreen({ personality, feedbackSubmitted, onRetake }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  async function shareQuiz() {
    const url = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
    const nav = navigator as Navigator;
    if (nav.share) {
      try {
        await nav.share({ title: 'Which Mess Personality Are You?', text: 'Find out your mess personality 🍛', url });
        return;
      } catch {
        /* fall through */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <main className="screen thanks screen-enter">
      <div className="thanks__mascot">
        <Mascot id={personality.id} pose="celebrate" motion="celebrate" label={`${personality.name} mascot celebrating`} />
      </div>
      <h1 className="thanks__title" ref={headingRef} tabIndex={-1}>
        {feedbackSubmitted ? 'Thanks for playing a small part in making every plate count!' : 'Thanks for playing!'}
      </h1>
      {feedbackSubmitted ? (
        <p className="thanks__sub">Your response has been received. 💛</p>
      ) : (
        <p className="thanks__sub">Every plate counts, and yours starts at the next meal.</p>
      )}

      <div className="thanks__reminder">
        <p className="eyebrow">Remember at the counter</p>
        <p className="thanks__mantra">{personality.mantra}</p>
      </div>

      <div className="thanks__actions">
        <button type="button" className="btn btn--accent btn--block" onClick={shareQuiz}>
          Send the quiz to a friend
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={onRetake}>
          Retake quiz
        </button>
        <p aria-live="polite" className="thanks__copied">{copied ? 'Link copied!' : ''}</p>
      </div>
    </main>
  );
}
