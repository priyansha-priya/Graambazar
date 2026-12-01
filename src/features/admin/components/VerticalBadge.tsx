/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

const VERTICAL_STYLES: Record<string, string> = {
  FOOD: 'bg-tangerine-50 text-tangerine-800 border-tangerine-200 dark:bg-tangerine-500/15 dark:text-tangerine-300 dark:border-tangerine-500/40',
  GROCERY: 'bg-taaza-50 text-taaza-800 border-taaza-200 dark:bg-taaza-500/15 dark:text-taaza-300 dark:border-taaza-500/40',
  AGRICULTURE: 'bg-lime-50 dark:bg-lime-500/15 text-lime-800 dark:text-lime-300 border-lime-200 dark:border-lime-500/40',
  HARDWARE: 'bg-info-soft text-info-ink border-info-line',
  ELECTRONICS: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/40',
  APPAREL: 'bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-500/40',
  FURNITURE: 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-500/40',
  ALL: 'bg-surface-muted text-ink-muted border-line-strong',
};

export interface VerticalBadgeProps {
  vertical: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const VerticalBadge: React.FC<VerticalBadgeProps> = ({
  vertical,
  size = 'sm',
  className = '',
}) => {
  const key = vertical.toUpperCase();
  const style =
    VERTICAL_STYLES[key] || 'bg-surface-muted text-ink-muted border-line';
  const sizeClass =
    size === 'sm'
      ? 'text-[10px] px-2 py-0.5 font-bold'
      : 'text-xs px-2.5 py-1 font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-full border uppercase tracking-wide select-none whitespace-nowrap ${style} ${sizeClass} ${className}`}
    >
      {vertical.replace(/_/g, ' ')}
    </span>
  );
};
