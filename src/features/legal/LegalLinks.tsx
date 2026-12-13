import React from 'react';
import { Link } from 'react-router-dom';
import { PRIVACY_POLICY_PATH, TERMS_PATH } from './legalInfo';

interface LegalLinksProps {
  className?: string;
  /** Open in a new tab, so a half-filled form (sign-up) is not lost. */
  newTab?: boolean;
}

const linkClass =
  'inline-flex min-h-11 items-center rounded-lg px-1 font-medium text-ink-muted underline decoration-line-strong underline-offset-4 transition-colors duration-[var(--tz-dur-fast)] hover:text-brand-ink hover:decoration-brand-ink';

/** "Privacy Policy · Terms & Conditions": the legal links for footers. */
export const LegalLinks: React.FC<LegalLinksProps> = ({ className = '', newTab = false }) => {
  const target = newTab ? { target: '_blank', rel: 'noopener' } : {};
  return (
    <nav aria-label="Legal" className={`flex flex-wrap items-center gap-x-2 text-xs ${className}`}>
      <Link to={PRIVACY_POLICY_PATH} className={linkClass} {...target}>
        Privacy Policy
      </Link>
      <span aria-hidden="true" className="text-ink-subtle">
        ·
      </span>
      <Link to={TERMS_PATH} className={linkClass} {...target}>
        Terms &amp; Conditions
      </Link>
    </nav>
  );
};
