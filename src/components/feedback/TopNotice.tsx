import React from 'react';
import { Tz } from '../ui/TzIcon';

/**
 * A short notice at the top, the same place and look as the app toast: over the header on phones,
 * top-right below the header on wider screens. The caller clears it after a few seconds.
 */
export const TopNotice: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="status"
    aria-live="polite"
    className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 flex justify-center px-3 md:top-[calc(env(safe-area-inset-top)+4.75rem)] md:justify-end md:px-6"
  >
    <div className="toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-slate-700 bg-inverse px-4 py-3 text-sm font-semibold leading-snug text-white shadow-2xl dark:border-white/15 md:w-auto md:max-w-sm">
      <Tz.Success className="h-5 w-5 shrink-0 text-green-300 [&_.tz-icon-accent]:stroke-current" />
      <span className="min-w-0 flex-1">{message}</span>
    </div>
  </div>
);
