import React, { InputHTMLAttributes, useId, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export interface AuthPasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
  showLeftIcon?: boolean;
}

/**
 * Password field tailored to Tazgo's centralized Input tokens
 * (h-11, rounded-xl, `line` border, `brand` focus ring) with an
 * accessible interactive Show/Hide password toggle button.
 */
export const AuthPasswordField: React.FC<AuthPasswordFieldProps> = ({
  label,
  error,
  helperText,
  showLeftIcon = true,
  id,
  className = '',
  disabled,
  required,
  ...props
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const generatedId = useId();
  const inputId = id || props.name || generatedId;

  return (
    <div className="w-full flex flex-col gap-1.5 text-left">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-ink flex items-center gap-1"
        >
          {label}
          {required && <span className="text-error font-bold">*</span>}
        </label>
      )}

      <div className="relative flex items-center w-full">
        {showLeftIcon && (
          <span
            className="absolute left-3.5 flex items-center pointer-events-none text-ink-muted"
            aria-hidden="true"
          >
            <Lock className="w-4 h-4" />
          </span>
        )}

        <input
          id={inputId}
          type={isVisible ? 'text' : 'password'}
          disabled={disabled}
          required={required}
          className={`auth-password-input w-full h-11 pr-12 text-sm text-ink bg-card border rounded-xl placeholder-ink-subtle transition-colors outline-none
            ${showLeftIcon ? 'pl-10' : 'pl-3.5'}
            ${
              error
                ? 'border-error focus:border-error focus:ring-1 focus:ring-error'
                : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
            }
            ${disabled ? 'bg-page text-ink-subtle cursor-not-allowed' : ''}
            ${className}`}
          {...props}
        />

        <button
          type="button"
          onClick={() => setIsVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-pressed={isVisible}
          aria-controls={inputId}
          title={isVisible ? 'Hide password' : 'Show password'}
          className={`absolute right-px top-px bottom-px z-10 w-11 rounded-r-[11px] flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            isVisible
              ? 'text-brand-ink bg-brand-soft hover:bg-brand-soft/70'
              : 'text-ink-muted hover:text-brand-ink hover:bg-surface-muted'
          }`}
        >
          {isVisible ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {error && <p className="text-xs text-error font-medium">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-ink-muted">{helperText}</p>
      )}
    </div>
  );
};
