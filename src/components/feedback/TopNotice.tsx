import React, { useEffect, useRef, useState } from 'react';
import { Tz } from '../ui/TzIcon';

/** How long a toast stays: 4 s, plus about 1 s per 40 characters past the first 40, at most 7 s. */
export const toastDurationMs = (message: string) =>
  Math.min(7000, 4000 + Math.max(0, message.length - 40) * 25);

/**
 * The one toast of the app: drops in at the top like a phone banner. On phones it sits over the
 * header, below the notch, camera or Dynamic Island (safe-area inset + a margin); on wider screens
 * top-right below the header. It hides itself (`onDone`) after `toastDurationMs`, paused while a
 * finger, mouse or keyboard focus is on it. A new message starts the time again.
 */
export const TopNotice: React.FC<{
  message: string;
  /** Called when the time is up; the caller clears its message. */
  onDone: () => void;
  /** Overrides the length-based time. */
  durationMs?: number;
  /** Optional button at the end, e.g. View or Dismiss. */
  action?: { label: string; onClick: () => void };
}> = ({ message, onDone, durationMs, action }) => {
  const [paused, setPaused] = useState(false);
  const total = durationMs ?? toastDurationMs(message);
  const left = useRef(total);
  const done = useRef(onDone);
  done.current = onDone;

  // A new message gets the full time again.
  useEffect(() => {
    left.current = total;
  }, [message, total]);

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = window.setTimeout(() => done.current(), left.current);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(800, left.current - (Date.now() - started));
    };
  }, [paused, message]);

  const pause = () => setPaused(true);
  const resume = () => setPaused(false);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex justify-center px-3 md:top-[calc(env(safe-area-inset-top)+4.75rem)] md:justify-end md:px-6"
    >
      <div
        onPointerEnter={pause}
        onPointerLeave={resume}
        onPointerCancel={resume}
        onFocus={pause}
        onBlur={resume}
        className="toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-slate-700 bg-inverse px-4 py-3 text-sm font-semibold leading-snug text-white shadow-2xl dark:border-white/15 md:w-auto md:max-w-sm"
      >
        <Tz.Success className="h-5 w-5 shrink-0 text-green-300 [&_.tz-icon-accent]:stroke-current" />
        <span className="min-w-0 flex-1">{message}</span>
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="-my-2 -mr-2 min-h-10 rounded-full px-3 font-bold text-accent underline-offset-2 hover:underline cursor-pointer"
          >
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
};
