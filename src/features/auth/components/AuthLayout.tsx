import React, { ReactNode, useState } from 'react';
import { ArrowLeft, Banknote, UtensilsCrossed, Zap } from 'lucide-react';
import heroImg from '../../../assets/images/auth_thali_grocery_stilllife_1795426742404.jpg';
import { AuthScreenType } from '../types';

export interface AuthLayoutProps {
  activeScreen: AuthScreenType;
  /** Kept for the callers; the layout no longer shows an eyebrow. */
  editorialEyebrow?: string;
  editorialHeading: string;
  editorialSubtext: string;
  /** Kept for the callers; each screen links to the others itself. */
  onChangeScreen?: (screen: AuthScreenType) => void;
  onReturnToMarketplace: () => void;
  children: ReactNode;
}

const TRUST_POINTS = [
  { icon: Zap, title: 'Fast delivery', text: 'Groceries and essentials in minutes' },
  { icon: UtensilsCrossed, title: 'Food near you', text: 'Hot meals from nearby kitchens' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when your order arrives' },
];

const BrandMark: React.FC = () => (
  <span
    className="w-9 h-9 shrink-0 rounded-full bg-brand text-on-brand flex items-center justify-center font-extrabold text-sm"
    aria-hidden="true"
  >
    TZ
  </span>
);

/**
 * Shell for the sign-in, sign-up and password screens. Phones get a slim brand bar and the form on
 * the page (no card), so the main button stays above the fold; from 1024 px the photo panel returns.
 */
export const AuthLayout: React.FC<AuthLayoutProps> = ({
  editorialHeading,
  editorialSubtext,
  onReturnToMarketplace,
  children,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="auth-surface min-h-dvh bg-page text-ink flex flex-col lg:grid lg:grid-cols-12">
      {/* Laptop: photo panel */}
      <aside className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-charcoal text-on-inverse flex-col justify-between min-h-dvh">
        {!imageFailed && (
          <img
            src={heroImg}
            alt="An Indian thali with fresh vegetables, spices and everyday groceries"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        {/* Scrim keeps the text readable over the photo */}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/60 to-charcoal/55" aria-hidden="true" />

        <button
          type="button"
          onClick={onReturnToMarketplace}
          className="relative z-10 m-10 self-start flex items-center gap-3 min-h-11 cursor-pointer"
        >
          <BrandMark />
          <span className="text-left">
            <span className="auth-display block text-lg font-extrabold tracking-tight leading-tight">Tazgo</span>
            <span className="block text-xs text-on-inverse/85">Fresh food. Fast essentials.</span>
          </span>
        </button>

        <div className="relative z-10 px-10 pb-12 space-y-6">
          <div className="space-y-2 max-w-md">
            <h2 className="auth-display text-3xl font-extrabold tracking-tight leading-tight">{editorialHeading}</h2>
            <p className="text-sm text-on-inverse/85 leading-relaxed">{editorialSubtext}</p>
          </div>
          <ul className="grid grid-cols-3 gap-4 pt-5 border-t border-on-inverse/15">
            {TRUST_POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {title}
                </p>
                <p className="text-xs text-on-inverse/75 leading-snug">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Phone and tablet: slim brand bar */}
      <header className="lg:hidden flex items-center justify-between gap-3 px-4 h-14 border-b border-line bg-card">
        <span className="flex items-center gap-2.5 min-w-0">
          <BrandMark />
          <span className="auth-display text-base font-extrabold tracking-tight">Tazgo</span>
        </span>
        <button
          type="button"
          onClick={onReturnToMarketplace}
          className="-mr-2 inline-flex items-center gap-1.5 min-h-11 px-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
      </header>

      <main className="lg:col-span-7 flex-1 flex flex-col px-4 sm:px-8 lg:px-12 lg:min-h-dvh">
        <div className="hidden lg:flex w-full max-w-[440px] mx-auto pt-4">
          <button
            type="button"
            onClick={onReturnToMarketplace}
            className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Tazgo
          </button>
        </div>

        <div className="w-full max-w-[440px] mx-auto flex-1 flex flex-col sm:justify-center py-6 sm:py-10 lg:py-4">
          <div className="sm:bg-card sm:border sm:border-line sm:rounded-2xl sm:shadow-xs sm:p-8 lg:animate-fade-in">
            {children}
          </div>
        </div>

        <footer className="w-full max-w-[440px] mx-auto py-4 lg:py-3 text-center text-xs text-ink-subtle">
          &copy; {new Date().getFullYear()} Tazgo
        </footer>
      </main>
    </div>
  );
};
