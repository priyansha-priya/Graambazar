/**
 * Every Tazgo brand file in one place (pack v1.1, files in public/assets/brand/).
 * Paths start with "/" so they work on deep links such as /partner/orders, and sit under
 * /assets/, which vercel.json serves as real files (not rewritten to index.html).
 */
const BASE = '/assets/brand';

export const BRAND_ASSETS = {
  /** Wordmark, 720 x 175. Indigo for light surfaces, white for dark or indigo ones. */
  wordmark: {
    indigo: `${BASE}/logos/tazgo-wordmark-indigo.svg`,
    white: `${BASE}/logos/tazgo-wordmark-white.svg`,
    ratio: 720 / 175,
  },
  /** Square app icon (opaque indigo tile): readable on any surface. */
  appIcon: `${BASE}/app-icons/tazgo-app-icon-opaque.svg`,
  /** One-colour section glyphs (currentColor), shown through a CSS mask. */
  sections: {
    food: `${BASE}/section-icons/tazgo-section-food.svg`,
    quick: `${BASE}/section-icons/tazgo-section-quick.svg`,
    clothing: `${BASE}/section-icons/tazgo-section-clothing.svg`,
    furniture: `${BASE}/section-icons/tazgo-section-furniture.svg`,
    allSections: `${BASE}/section-icons/tazgo-section-all-sections.svg`,
  },
} as const;
