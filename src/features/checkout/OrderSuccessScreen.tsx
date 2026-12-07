import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';

/** How long the screen stays before moving on to the order. */
export const ORDER_SUCCESS_MS = 5000;

/**
 * Full-screen "order placed" moment after checkout: a check that draws itself, the order number,
 * and a bar showing the time left before `onDone`; the order page is already open behind it. "Track order" skips the wait.
 */
export const OrderSuccessScreen: React.FC<{ orderNumber: string; onDone: () => void }> = ({ orderNumber, onDone }) => {
  const trackRef = useRef<HTMLButtonElement>(null);
  // The latest callback, so the timer starts once and never restarts on a parent re-render.
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    trackRef.current?.focus();
    const timer = window.setTimeout(() => doneRef.current(), ORDER_SUCCESS_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-success-title"
      aria-describedby="order-success-detail"
      // The only control: Tab stays on it instead of reaching the page behind.
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          event.preventDefault();
          trackRef.current?.focus();
        }
      }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-page px-6 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center"
    >
      <div className="order-success-badge relative flex h-24 w-24 items-center justify-center rounded-full bg-success-fill text-white shadow-lg">
        <span className="order-success-ring absolute inset-0 rounded-full border-4 border-success-fill" aria-hidden="true" />
        <svg viewBox="0 0 52 52" className="h-12 w-12" aria-hidden="true">
          <path
            className="order-success-check"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14 27 l8 8 l16 -18"
          />
        </svg>
      </div>

      <div className="order-success-text mt-6">
        <h1 id="order-success-title" className="text-2xl font-extrabold text-ink">
          Order placed!
        </h1>
        <p id="order-success-detail" className="mt-1 text-sm text-ink-muted">
          Order <span className="font-semibold text-ink tabular-nums">{orderNumber}</span> is on its way to the shop.
        </p>
      </div>

      <div className="order-success-text mt-8 w-full max-w-xs">
        <div className="h-1 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <div
            className="order-success-progress h-full origin-left rounded-full bg-success-fill"
            style={{ animationDuration: `${ORDER_SUCCESS_MS}ms` }}
          />
        </div>
        <p className="mt-2 text-xs text-ink-muted">Opening your order…</p>
        <button
          ref={trackRef}
          type="button"
          onClick={onDone}
          className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-5 text-sm font-bold text-on-brand transition-[scale,background-color] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-brand-hover active:scale-[0.97] cursor-pointer"
        >
          Track order <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
