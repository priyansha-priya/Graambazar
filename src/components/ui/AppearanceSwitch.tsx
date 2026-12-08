import React, { useId } from 'react';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useTheme, type ColorSchemePreference } from '../../contexts/ThemeContext';

const OPTIONS: { value: ColorSchemePreference; label: string; Icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

/** Appearance row: light / dark / follow the device. Used in the customer drawer and the portal account menus. */
export const AppearanceSwitch: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { colorScheme, setColorScheme } = useTheme();
  const labelId = useId();
  return (
    <div className={`space-y-1 ${className}`}>
      <p id={labelId} className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
        Appearance
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="mx-3 grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
        {OPTIONS.map(({ value, label, Icon }) => {
          const selected = colorScheme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setColorScheme(value)}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                selected ? 'bg-card text-brand-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
