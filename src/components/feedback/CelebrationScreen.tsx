import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Confetti } from './Confetti';

/** How long the screen stays before moving on. */
export const CELEBRATION_MS = 5000;
/** The fade-out before `onDone` (matches `.celebrate-leave` in index.css). */
const LEAVE_MS = 200;

/**
 * Full-screen success moment (order placed, order delivered). In order: the badge pops in, the
 * check draws itself, confetti bursts from the badge and a ring spreads; the title, message and
 * the countdown bar rise in one after another. After 5 s (or on the button) it fades out, then
 * `onDone`. Reduced motion: no confetti or movement, only fades; the wait stays.
 */
export const CelebrationScreen: React.FC<{
  title: string;
  detail: React.ReactNode;
  /** Under the bar, e.g. "Opening your order…". */
  countdownLabel: string;
  actionLabel: string;
  onDone: () => void;
}> = ({ title, detail, countdownLabel, actionLabel, onDone }) => {
  const actionRef = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  // The latest callback, so the timers start once and never restart on a parent re-render.
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const leftRef = useRef(false);

  const leave = useCallback(() => {
    if (leftRef.current) return;
    leftRef.current = true;
    setLeaving(true);
    window.setTimeout(() => doneRef.current(), LEAVE_MS);
  }, []);

  useEffect(() => {
    actionRef.current?.focus();
    const timer = window.setTimeout(leave, CELEBRATION_MS);
    return () => window.clearTimeout(timer);
  }, [leave]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebrate-title"
      aria-describedby="celebrate-detail"
      // The only control: Tab stays on it instead of reaching the page behind.
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          event.preventDefault();
          actionRef.current?.focus();
        }
      }}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-page px-6 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center ${
        leaving ? 'celebrate-leave' : ''
      }`}
    >
      <div className="relative">
        <Confetti />
        <div className="celebrate-badge relative flex h-24 w-24 items-center justify-center rounded-full bg-success-fill text-white shadow-lg">
          <span className="celebrate-ring absolute inset-0 rounded-full border-4 border-success-fill" aria-hidden="true" />
          <svg viewBox="0 0 52 52" className="h-12 w-12" aria-hidden="true">
            <path
              className="celebrate-check"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14 27 l8 8 l16 -18"
            />
          </svg>
        </div>
      </div>

      <h1 id="celebrate-title" className="celebrate-rise mt-7 text-2xl font-extrabold text-ink" style={{ animationDelay: '360ms' }}>
        {title}
      </h1>
      <p id="celebrate-detail" className="celebrate-rise mt-1 max-w-xs text-sm text-ink-muted" style={{ animationDelay: '420ms' }}>
        {detail}
      </p>

      <div className="celebrate-rise mt-8 w-full max-w-xs" style={{ animationDelay: '480ms' }}>
        <div className="h-1 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <div className="celebrate-progress h-full origin-left rounded-full bg-success-fill" style={{ animationDuration: `${CELEBRATION_MS}ms` }} />
        </div>
        <p className="mt-2 text-xs text-ink-muted">{countdownLabel}</p>
        <button
          ref={actionRef}
          type="button"
          onClick={leave}
          className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-5 text-sm font-bold text-on-brand transition-[scale,background-color] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-brand-hover active:scale-[0.97] cursor-pointer"
        >
          {actionLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
