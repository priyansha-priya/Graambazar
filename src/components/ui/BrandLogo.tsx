import React from 'react';
import { BRAND_ASSETS } from '../../config/brandAssets';

interface BrandLogoProps {
  /** wordmark: the full "Tazgo" logo. mark: the square app icon. */
  variant?: 'wordmark' | 'mark';
  /** auto: indigo in light mode, white in dark mode. onDark: always white (photo or indigo panels). */
  tone?: 'auto' | 'onDark';
  /** Height in px. Width follows the logo's shape, so nothing shifts while it loads. */
  size?: number;
  className?: string;
  /** Leave empty when a visible "Tazgo" label sits next to it. */
  alt?: string;
}

/** The Tazgo logo. Plain images with fixed sizes: no layout shift, no extra requests per mode. */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'wordmark',
  tone = 'auto',
  size = 28,
  className = '',
  alt = 'Tazgo',
}) => {
  if (variant === 'mark') {
    return (
      <img
        src={BRAND_ASSETS.appIcon}
        alt={alt}
        width={size}
        height={size}
        className={`shrink-0 rounded-[22%] ${className}`}
        decoding="async"
      />
    );
  }

  const width = Math.round(size * BRAND_ASSETS.wordmark.ratio);
  const common = { width, height: size, decoding: 'async' as const };
  if (tone === 'onDark') {
    return <img src={BRAND_ASSETS.wordmark.white} alt={alt} {...common} className={`shrink-0 ${className}`} />;
  }
  return (
    <span className={`inline-flex shrink-0 ${className}`}>
      <img src={BRAND_ASSETS.wordmark.indigo} alt={alt} {...common} className="dark:hidden" />
      <img src={BRAND_ASSETS.wordmark.white} alt={alt} {...common} className="hidden dark:block" />
    </span>
  );
};

/** A section glyph that takes the text colour (CSS mask), so it follows light and dark mode. */
export const makeBrandGlyph = (url: string, name: string) => {
  const Glyph: React.FC<{ className?: string }> = ({ className = '' }) => (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        maskImage: `url(${url})`,
        WebkitMaskImage: `url(${url})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  );
  Glyph.displayName = `BrandGlyph(${name})`;
  return Glyph;
};

export const BrandGlyph = {
  Food: makeBrandGlyph(BRAND_ASSETS.sections.food, 'Food'),
  Quick: makeBrandGlyph(BRAND_ASSETS.sections.quick, 'Quick'),
  Clothing: makeBrandGlyph(BRAND_ASSETS.sections.clothing, 'Clothing'),
  Furniture: makeBrandGlyph(BRAND_ASSETS.sections.furniture, 'Furniture'),
  AllSections: makeBrandGlyph(BRAND_ASSETS.sections.allSections, 'AllSections'),
  Storefront: makeBrandGlyph(BRAND_ASSETS.sections.storefront, 'Storefront'),
};
