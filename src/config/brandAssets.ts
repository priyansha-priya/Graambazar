/**
 * Every Tazgo brand file in one place (packs v1.1 and v1.2, files in public/assets/brand/).
 * Paths start with "/" so they work on deep links such as /partner/orders, and sit under
 * /assets/, which vercel.json serves as real files (not rewritten to index.html).
 */
const BASE = '/assets/brand';

export const BRAND_ASSETS = {
  /** Wordmark, 720 x 175. Indigo for light surfaces, white for dark or indigo ones. */
  wordmark: {
    indigo: `${BASE}/logos/tazgo-wordmark-indigo.svg`,
    white: `${BASE}/logos/tazgo-wordmark-white.svg`,
    /** PNG of the white wordmark (480 x 117) for emails, which can't show SVG. Loaded by the backend's email header. */
    whitePng: `${BASE}/logos/tazgo-wordmark-white-480.png`,
    ratio: 720 / 175,
    /** Saffron with outlined text (v1.2). For dark or indigo surfaces; not used on a screen yet. */
    saffron: `${BASE}/logos/tazgo-wordmark-saffron-outlined.svg`,
  },
  /** Large wordmark + tagline "ONE APP • MANY NEEDS • QUICK DELIVERY" (v1.2). Not used on a screen yet. */
  largeTagline: {
    indigo: `${BASE}/logos/tazgo-large-tagline-indigo.svg`,
    white: `${BASE}/logos/tazgo-large-tagline-white.svg`,
  },
  /** Square app icon (opaque indigo tile): readable on any surface. */
  appIcon: `${BASE}/app-icons/tazgo-app-icon-opaque.svg`,
  /** Full-bleed icon for the manifest "maskable" entry (mark inside the 80 % safe zone). */
  appIconMaskable: `${BASE}/app-icons/tazgo-app-icon-maskable-512.png`,
  /** Android notification badge, 96 x 96, white on clear. Used in firebase-messaging-sw.js. */
  pushBadge: `${BASE}/push-badge/tazgo-push-badge-android-96.png`,
  /** Open Graph / Twitter share image, 1200 x 630. index.html holds the full https URL. */
  socialShare: `${BASE}/social/tazgo-social-share-1200x630.png`,
  /** One-colour section glyphs (currentColor), shown through a CSS mask. */
  sections: {
    food: `${BASE}/section-icons/tazgo-section-food.svg`,
    quick: `${BASE}/section-icons/tazgo-section-quick.svg`,
    clothing: `${BASE}/section-icons/tazgo-section-clothing.svg`,
    furniture: `${BASE}/section-icons/tazgo-section-furniture.svg`,
    allSections: `${BASE}/section-icons/tazgo-section-all-sections.svg`,
    /** Fallback for a section without its own icon. */
    storefront: `${BASE}/section-icons/tazgo-section-fallback-storefront.svg`,
  },
} as const;
