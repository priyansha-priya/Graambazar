import React, { ReactNode } from 'react';
import { TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react';

export interface KPICardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  helperText?: string;
  badgeText?: string;
  iconBgClass?: string;
  className?: string;
  size?: 'sm' | 'md';
  onClick?: () => void;
  actionLabel?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  icon,
  trend,
  helperText,
  badgeText,
  iconBgClass = 'bg-brand-soft text-brand-ink',
  className = '',
  size = 'md',
  onClick,
  actionLabel,
}) => {
  const isCompact = size === 'sm';
  const baseClasses = `w-full h-full text-left bg-card rounded-2xl border border-line shadow-xs transition-[border-color,box-shadow] duration-[var(--tz-dur-fast)] flex flex-col justify-between ${
    isCompact ? 'p-4' : 'p-5'
  } ${
    onClick
      ? 'group cursor-pointer hover:border-brand/60 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1'
      : 'hover:shadow-sm'
  } ${className}`;

  const content = (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <p
          className={`font-semibold uppercase tracking-wider text-ink-muted leading-snug ${
            isCompact ? 'text-xs' : 'text-xs'
          }`}
        >
          {title}
        </p>
        <div
          className={`${
            isCompact ? 'w-9 h-9 rounded-xl' : 'w-10 h-10 rounded-xl'
          } flex items-center justify-center shrink-0 ${iconBgClass}`}
        >
          {icon}
        </div>
      </div>

      <div className={isCompact ? 'mt-2.5' : 'mt-3'}>
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span
              className={`${
                isCompact ? 'text-xl' : 'text-2xl'
              } min-w-0 font-bold tracking-tight text-ink tabular-nums [overflow-wrap:anywhere]`}
            >
              {value}
            </span>
            {badgeText && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-surface-muted text-ink-muted shrink-0">
                {badgeText}
              </span>
            )}
          </div>
          {onClick && (
            <ArrowUpRight className="w-3.5 h-3.5 text-ink-subtle group-hover:text-brand-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[translate,color] shrink-0" />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-2 min-w-0">
            {trend && (
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-semibold shrink-0 ${
                  trend.isPositive ? 'text-success' : 'text-error'
                }`}
              >
                {trend.isPositive ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {trend.value}
              </span>
            )}
            {helperText && (
              <span
                className={`${
                  isCompact ? 'text-xs' : 'text-xs'
                } text-ink-muted truncate`}
              >
                {helperText}
              </span>
            )}
          </div>
          {onClick && actionLabel && (
            <span className="text-xs font-semibold text-brand-ink opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100 transition-opacity shrink-0">
              {actionLabel}
            </span>
          )}
        </div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClasses}>
        {content}
      </button>
    );
  }

  return <div className={baseClasses}>{content}</div>;
};
