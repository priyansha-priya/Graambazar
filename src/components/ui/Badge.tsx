import React, { ReactNode } from 'react';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'primary';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  pulsing?: boolean;
  className?: string;
  children: ReactNode;
}

/** Badge colours per variant; status pills built outside `Badge` (menus, chips) reuse these. */
export const BADGE_TONES: Record<BadgeVariant, { bg: string; text: string; dotColor: string }> = {
    success: {
      bg: 'bg-success-soft border border-success-line',
      text: 'text-success-ink',
      dotColor: 'bg-success-fill',
    },
    warning: {
      bg: 'bg-warning-soft border border-warning-line',
      text: 'text-warning-ink',
      dotColor: 'bg-warning-fill',
    },
    error: {
      bg: 'bg-error-soft border border-error-line',
      text: 'text-error-ink',
      dotColor: 'bg-error-fill',
    },
    info: {
      bg: 'bg-info-soft border border-info-line',
      text: 'text-info-ink',
      dotColor: 'bg-info-fill',
    },
    neutral: {
      bg: 'bg-surface-muted border border-line-strong',
      text: 'text-ink-muted',
      dotColor: 'bg-ink-muted',
    },
    primary: {
      bg: 'bg-brand-soft border border-brand-soft-line',
      text: 'text-brand-ink',
      dotColor: 'bg-brand',
    },
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  dot = false,
  pulsing = false,
  className = '',
  children,
}) => {
  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'text-xs px-2 py-0.5 font-medium gap-1',
    md: 'text-xs px-2.5 py-1 font-semibold gap-1.5',
  };

  const current = BADGE_TONES[variant];

  return (
    <span
      className={`inline-flex items-center rounded-full select-none ${sizeStyles[size]} ${current.bg} ${current.text} ${className}`}
    >
      {dot && (
        <span className="relative flex h-2 w-2">
          {pulsing && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${current.dotColor}`}
            />
          )}
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${current.dotColor}`}
          />
        </span>
      )}
      {children}
    </span>
  );
};
