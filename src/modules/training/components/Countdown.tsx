import { useEffect, useState } from 'react';

/**
 * Film-leader style countdown (5 → 1): a red sector sweeps clockwise over a light-blue ring once over the whole countdown,
 * with crosshair lines, a red inner circle and the remaining seconds in the middle.
 * Purely visual: the session timing is owned by the hook (`endsAt`), this only reads the clock.
 */
export const Countdown = ({ endsAt, totalMs }: { endsAt: number; totalMs: number }) => {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    let id = 0;
    const tick = () => { setNow(performance.now()); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  const remaining = Math.max(0, endsAt - now);
  const seconds = Math.max(1, Math.ceil(remaining / 1000));
  const total = Math.max(1, Math.ceil(totalMs / 1000));
  // fraction of the whole countdown already elapsed → the red sweep fills the ring exactly once, full at 0
  const sweep = Math.min(1, Math.max(0, 1 - remaining / Math.max(1, totalMs)));
  const R = 160, C = 2 * Math.PI * R;
  return (
    <div className="bm-countdown" role="timer" aria-live="assertive" aria-label={String(seconds)}>
      <svg viewBox="0 0 400 400">
        <circle cx="200" cy="200" r={R} fill="none" stroke="#9ccbf5" strokeWidth="40" />
        <circle cx="200" cy="200" r={R} fill="none" stroke="#e8352a" strokeWidth="40"
          strokeDasharray={`${C * sweep} ${C}`} transform="rotate(-90 200 200)" />
        <g stroke="#9ccbf5" strokeWidth="6">
          <line x1="200" y1="60" x2="200" y2="122" /><line x1="200" y1="278" x2="200" y2="340" />
          <line x1="60" y1="200" x2="122" y2="200" /><line x1="278" y1="200" x2="340" y2="200" />
        </g>
        <circle cx="200" cy="200" r="78" fill="#fff" stroke="#e8352a" strokeWidth="9" />
        <text key={seconds} x="200" y="200" dy="0.35em" textAnchor="middle" className="bm-countdown-num">{seconds}</text>
      </svg>
      {total > 1 && <div className="bm-countdown-dots">{Array.from({ length: total }, (_, i) => <i key={i} className={i < total - seconds ? 'done' : ''} />)}</div>}
    </div>
  );
};
