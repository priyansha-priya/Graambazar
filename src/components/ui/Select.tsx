import React, { SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      options,
      error,
      helperText,
      placeholder = 'Select an option',
      id,
      className = '',
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const selectId = id || props.name || Math.random().toString(36).substring(7);

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={selectId}
            className="text-xs font-semibold uppercase tracking-wider text-ink flex items-center gap-1"
          >
            {label}
            {required && <span className="text-error font-bold">*</span>}
          </label>
        )}

        <div className="relative flex items-center w-full">
          <select
            id={selectId}
            ref={ref}
            disabled={disabled}
            className={`w-full h-11 pl-3.5 pr-10 text-base sm:text-sm text-ink bg-card border rounded-xl appearance-none transition-colors
              ${
                error
                  ? 'border-error focus:border-error focus:ring-1 focus:ring-error'
                  : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
              }
              ${disabled ? 'bg-page text-ink-subtle cursor-not-allowed' : 'cursor-pointer'}
              outline-none ${className}`}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <span className="absolute right-3.5 pointer-events-none text-ink-muted">
            <ChevronDown className="w-4 h-4" />
          </span>
        </div>

        {error && <p className="text-xs text-error font-medium">{error}</p>}
        {!error && helperText && (
          <p className="text-xs text-ink-muted">{helperText}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
