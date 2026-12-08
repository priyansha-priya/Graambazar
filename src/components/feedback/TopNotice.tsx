import React from 'react';
import { Tz } from '../ui/TzIcon';

/**
 * The one toast of the app: drops in at the top like a phone banner. On phones it sits over the
 * header, below the notch, camera or Dynamic Island (safe-area inset + a margin); on wider screens
 * top-right below the header. The caller clears it after a few seconds.
 */
export const TopNotice: React.FC<{
  message: string;
  /** Optional button at the end, e.g. View or Dismiss. */
  action?: { label: string; onClick: () => void };
}> = ({ message, action }) => (
  <div
    role="status"
    aria-live="polite"
    className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex justify-center px-3 md:top-[calc(env(safe-area-inset-top)+4.75rem)] md:justify-end md:px-6"
  >
    <div className="toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-slate-700 bg-inverse px-4 py-3 text-sm font-semibold leading-snug text-white shadow-2xl dark:border-white/15 md:w-auto md:max-w-sm">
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
