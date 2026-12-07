import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Section mode, set as data-mode on <html>: `quick` for quick commerce, `food` for everything else.
 * No colours depend on it any more (one indigo + saffron brand, see tokens.css).
 */
export type BrandMode = 'food' | 'quick';
export type ColorSchemePreference = 'light' | 'dark' | 'system';
export type ResolvedColorScheme = 'light' | 'dark';

/** Saved on this device; index.html reads it before React starts to avoid a light flash. */
export const COLOR_SCHEME_STORAGE_KEY = 'tazgo.colorScheme';

/** The section mode of a home tab (sets data-mode; no colours depend on it since the one-brand change). */
export const brandModeForVertical = (verticalId: string | null | undefined, kind?: string): BrandMode =>
  kind === 'QUICK' || verticalId === 'QUICK' ? 'quick' : 'food';

interface ThemeContextValue {
  mode: BrandMode;
  setMode: (mode: BrandMode) => void;
  colorScheme: ColorSchemePreference;
  setColorScheme: (scheme: ColorSchemePreference) => void;
  /** The scheme on screen: the preference, the system setting for `system`, light when forced. */
  resolvedColorScheme: ResolvedColorScheme;
  /** Screens that are not dark-ready yet (the Udhari screens) force the light scheme. */
  setLightOnly: (lightOnly: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const DARK_QUERY = '(prefers-color-scheme: dark)';

function readSavedScheme(): ColorSchemePreference {
  try {
    const saved = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

const systemPrefersDark = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;

/** index.html sets data-mode before React starts; start from it so the first paint matches. */
function readInitialMode(): BrandMode {
  const mode = typeof document !== 'undefined' ? document.documentElement.dataset.mode : undefined;
  return mode === 'quick' ? mode : 'food';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<BrandMode>(readInitialMode);
  const [colorScheme, setColorSchemeState] = useState<ColorSchemePreference>(readSavedScheme);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const [lightOnly, setLightOnly] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const setColorScheme = useCallback((scheme: ColorSchemePreference) => {
    setColorSchemeState(scheme);
    try {
      if (scheme === 'system') localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      else localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
    } catch {
      // Remembering the scheme is only a convenience.
    }
  }, []);

  const wantsDark = colorScheme === 'dark' || (colorScheme === 'system' && systemDark);
  const resolvedColorScheme: ResolvedColorScheme = wantsDark && !lightOnly ? 'dark' : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = mode;
    root.classList.toggle('dark', resolvedColorScheme === 'dark');
    // The status bar follows the scheme in use, also when it differs from the phone's setting.
    const headerColour = getComputedStyle(root).getPropertyValue('--tz-surface-elevated').trim();
    if (headerColour) {
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', headerColour));
    }
  }, [mode, resolvedColorScheme]);

  const value = useMemo(
    () => ({ mode, setMode, colorScheme, setColorScheme, resolvedColorScheme, setLightOnly }),
    [mode, colorScheme, setColorScheme, resolvedColorScheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}

/**
 * Recolours one part of the page in another section's brand (e.g. a Quick rail on the Food tab).
 * CSS variables cascade, so everything inside picks up that section's `brand` tokens.
 * `display: contents` by default, so the wrapper does not change layout.
 */
export const ThemeScope: React.FC<{ mode: BrandMode; className?: string; children: React.ReactNode }> = ({
  mode,
  className = 'contents',
  children,
}) => (
  <div data-mode={mode} className={className}>
    {children}
  </div>
);
