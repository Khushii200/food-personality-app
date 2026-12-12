import { useId, useState } from 'react';
import { Mascot } from '../mascots/Mascot';
import type { Personality } from '../quiz/personalities';
import {
  INTENTION_OPTIONS,
  INTENTION_QUESTION,
  PLAN_MAX_LENGTH,
  PLAN_QUESTION,
  REFLECTION_OPTIONS,
  REFLECTION_QUESTION,
  type Intention,
  type Reflection,
} from '../quiz/feedback';
import type { FeedbackAnswers, SubmitResult } from '../data/submission';
import './FeedbackForm.css';

interface Props {
  personality: Personality;
  onSubmit: (answers: FeedbackAnswers) => Promise<SubmitResult>;
  onSkip: () => void;
}

function PillGroup<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: readonly T[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset className="fb__q">
      <legend className="fb__legend">{legend}</legend>
      <div className="fb__pills">
        {options.map((o) => (
          <label key={o} className={`pill ${value === o ? 'pill--on' : ''}`}>
            <input type="radio" className="visually-hidden" name={name} value={o} checked={value === o} onChange={() => onChange(o)} />
            <span className="pill__dot" aria-hidden="true" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const ERROR_COPY: Record<Exclude<SubmitResult, { ok: true }>['reason'], string> = {
  network: "We couldn't reach our server, so your response is NOT saved yet. Check your connection and try again.",
  server: 'Our response collector had a hiccup, so your response is NOT saved yet. Please try again in a moment.',
  not_configured: "Response collection isn't switched on yet, so nothing was saved. (Organisers: see docs/EXCEL_SETUP.md.)",
  rejected: 'Something about this response looked off and it was not saved. Please try again.',
};

export function FeedbackForm({ personality, onSubmit, onSkip }: Props) {
  const [reflection, setReflection] = useState<Reflection | null>(null);
  const [intention, setIntention] = useState<Intention | null>(null);
  const [plan, setPlan] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [error, setError] = useState('');
  const [triedSubmit, setTriedSubmit] = useState(false);
  const planId = useId();
  const ready = !!reflection && !!intention;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTriedSubmit(true);
    if (!ready || status === 'sending') return;
    setStatus('sending');
    const result = await onSubmit({ reflection, intention, plan: plan.trim() });
    // On success the parent moves on to the thank-you screen.
    if (!result.ok) {
      setStatus('error');
      setError(ERROR_COPY[result.reason]);
    }
  }

  return (
    <main className="screen fb screen-enter">
      <div className="fb__head">
        <div className="fb__mascot">
          <Mascot id={personality.id} pose="thinking" motion="bob" decorative />
        </div>
        <div>
          <h1 className="fb__title">One last thing…</h1>
          <p className="fb__sub">We're curious. Did this little quiz make you think differently about your plate?</p>
        </div>
      </div>

      <p className="fb__privacy">
        <span aria-hidden="true">🔒</span>
        <span>
          <strong>Anonymous, for an academic project.</strong> Your quiz answers and this feedback are collected
          anonymously for a Behaviour Design research project at FLAME University. No names, emails or student IDs.
          Please don't type personal details below.
        </span>
      </p>

      <form className="card fb__form" onSubmit={handleSubmit} noValidate>
        <PillGroup name="reflection" legend={REFLECTION_QUESTION} options={REFLECTION_OPTIONS} value={reflection} onChange={setReflection} />
        <PillGroup name="intention" legend={INTENTION_QUESTION} options={INTENTION_OPTIONS} value={intention} onChange={setIntention} />

        <div className="fb__q">
          <label htmlFor={planId} className="fb__legend">
            {PLAN_QUESTION} <span className="fb__optional">(optional)</span>
          </label>
          <textarea
            id={planId}
            className="fb__textarea"
            rows={3}
            maxLength={PLAN_MAX_LENGTH}
            placeholder="Tell us your little next-meal plan..."
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            aria-describedby={`${planId}-count`}
          />
          <p id={`${planId}-count`} className="fb__count">
            {plan.length}/{PLAN_MAX_LENGTH}
          </p>
        </div>

        {triedSubmit && !ready && (
          <p className="fb__warn" role="alert">
            Just tap an answer for the first two questions. That's all we need!
          </p>
        )}
        {status === 'error' && (
          <p className="fb__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--block" disabled={status === 'sending'} aria-disabled={!ready}>
          {status === 'sending' ? 'Saving… (a few seconds)' : status === 'error' ? 'Try again' : 'Submit my response'}
        </button>
        <button type="button" className="link-btn fb__skip" onClick={onSkip} disabled={status === 'sending'}>
          Skip feedback
        </button>
      </form>
    </main>
  );
}
