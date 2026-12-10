import React, { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  children: ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...props
}) => {
  // Press: a quick scale-down on enabled buttons (Tailwind 4 writes it as the `scale` property).
  // Only scale / transform, colours and shadow transition.
  const baseStyles =
    'relative inline-flex items-center justify-center font-medium transition-[scale,transform,background-color,border-color,color,box-shadow,filter] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] enabled:active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none';

  const sizeStyles: Record<ButtonSize, string> = {
    // 32 px tall to look compact; the invisible ::before stretches the tap area to 44 px.
    // Corners: 12 px (8 px on the small size, where 12 px would read as a pill).
    sm: "h-8 px-3.5 text-xs gap-1.5 rounded-lg before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-['']",
    md: 'h-11 px-5 text-sm gap-2 rounded-xl',
    lg: 'h-[50px] px-8 text-base gap-2.5 shadow-sm rounded-xl',
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      'bg-brand hover:bg-brand-hover active:bg-brand-hover text-on-brand shadow-sm hover:shadow',
    secondary:
      'bg-card hover:bg-page active:bg-surface-muted text-ink border border-line',
    outline:
      'bg-transparent hover:bg-brand-soft text-brand-ink border-[1.5px] border-brand',
    destructive:
      'bg-error-fill hover:brightness-90 active:brightness-[0.8] text-white shadow-sm',
    ghost:
      'bg-transparent hover:bg-surface-muted active:bg-line text-ink',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      )}
    </button>
  );
};
