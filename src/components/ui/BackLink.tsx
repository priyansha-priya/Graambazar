import React from 'react';
import { ArrowLeft } from 'lucide-react';

/** "← Continue shopping" / "← My orders": a 44 px text link above a page title. */
export const BackLink: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-brand-ink cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-brand-soft"
  >
    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {children}
  </button>
);
