/**
 * Tazgo Dual-Mode Design System: values for code that needs colours in JavaScript (charts,
 * canvas, inline styles). Components use the Tailwind tokens from `src/styles/tokens.css`
 * (`bg-brand`, `text-ink`, `border-line`, …), which follow the section mode and dark mode.
 * Keep the two files in sync.
 */

export const brandScales = {
  /** Tazgo Tangerine: food and every non-quick shop section. 500 is the brand colour. */
  tangerine: {
    50: '#FFF4EE', 100: '#FFE6D9', 200: '#FFCAB0', 300: '#FFA77E', 400: '#FF7F4A', 500: '#FF5A1F',
    600: '#EB4310', 700: '#C2340B', 800: '#9A2B10', 900: '#7C2612', 950: '#431007',
  },
  /** Taaza Emerald: quick commerce. 500 is the brand colour. */
  taaza: {
    50: '#E9FBF2', 100: '#CBF5E1', 200: '#9AEAC6', 300: '#5FD9A6', 400: '#26C585', 500: '#00B16A',
    600: '#009158', 700: '#00734A', 800: '#005C3C', 900: '#004B32', 950: '#002A1C',
  },
  turmeric: { 50: '#FFF8E1', 100: '#FFEDB3', 500: '#FFB800', 700: '#8A5A00' },
  charcoal: '#181A1F',
  alabaster: '#F8F9FA',
} as const;

export type BrandModeName = 'food' | 'quick' | 'portal';

/**
 * What `brand*` resolves to per section. Fills use the 700 step because white text on the pure
 * brand colours fails WCAG AA; `vivid` is the pure colour for icons and illustrations.
 */
export const brandModes: Record<BrandModeName, {
  primary: string; hover: string; inkLight: string; inkDark: string; vivid: string; softBg: string;
}> = {
  food: {
    primary: brandScales.tangerine[700], hover: brandScales.tangerine[800],
    inkLight: brandScales.tangerine[700], inkDark: brandScales.tangerine[400],
    vivid: brandScales.tangerine[500], softBg: brandScales.tangerine[50],
  },
  quick: {
    primary: brandScales.taaza[700], hover: brandScales.taaza[800],
    inkLight: brandScales.taaza[700], inkDark: brandScales.taaza[400],
    vivid: brandScales.taaza[500], softBg: brandScales.taaza[50],
  },
  /** Seller and admin portals until they move to the new palette. */
  portal: {
    primary: '#218838', hover: '#176B2C', inkLight: '#218838', inkDark: '#218838',
    vivid: '#218838', softBg: '#E8F5E9',
  },
};

export const semanticColors = {
  light: {
    background: '#F8F9FA', surface: '#FFFFFF', surfaceElevated: '#FFFFFF', surfaceMuted: '#F1F3F5',
    textPrimary: '#181A1F', textSecondary: '#5F6672', textSubtle: '#8A919C',
    border: '#E4E6EA', borderStrong: '#CDD1D7',
    accent: '#FFB800', success: '#15803D', warning: '#B45309', error: '#DC2626', info: '#2563EB',
  },
  dark: {
    background: '#181A1F', surface: '#20232A', surfaceElevated: '#282C34', surfaceMuted: '#2E323B',
    textPrimary: '#F1F3F5', textSecondary: '#A4ABB8', textSubtle: '#7C8493',
    border: '#353A44', borderStrong: '#4A505C',
    accent: '#FFB800', success: '#4ADE80', warning: '#FBBF24', error: '#F87171', info: '#60A5FA',
  },
} as const;

export const fonts = {
  sans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  display: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
} as const;

export const themeDimensions = {
  button: {
    sm: 'h-8 px-3 text-xs',
    md: 'h-[42px] px-5 text-sm',
    lg: 'h-[50px] px-8 text-base',
  },
  input: {
    height: 'h-11', // 44px
    radius: 'rounded-xl',
  },
  card: {
    radius: 'rounded-xl',
    padding: 'p-5 sm:p-6',
    border: 'border border-line',
    shadow: 'shadow-sm',
  },
  modal: {
    radius: 'rounded-2xl',
    maxWidth: 'max-w-lg',
  },
  sidebar: {
    width: 'w-64',
    collapsedWidth: 'w-18',
  },
  header: {
    height: 'h-16',
  },
} as const;

export const themeBreakpoints = {
  mobileSm: 320,
  mobileMd: 375,
  tablet: 768,
  desktop: 1024,
  desktopWide: 1440,
  ultraWide: 1920,
} as const;
