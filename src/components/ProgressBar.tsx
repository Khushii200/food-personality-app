import './ProgressBar.css';

/** Accessible progress bar: fills as questions are answered. */
export function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="Quiz progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-valuetext={`Question ${current} of ${total}`}
    >
      <div className="progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
