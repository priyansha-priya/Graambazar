import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_PLACEHOLDERS, useLegalDetails, type LegalInfoKey } from './legalInfo';

/** One section of a legal document: its anchor id, heading and text. */
export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

export interface LegalDocument {
  title: string;
  /** For the <meta name="description"> while the page is open. */
  description: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}

/** Body paragraph at a readable measure. */
export const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[15px] sm:text-base leading-7 text-ink-muted">{children}</p>
);

/** A sub-heading inside a section. */
export const Sub: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="pt-2 text-base font-semibold text-ink">{children}</h3>
);

/** A bulleted list; items may start with a bold lead-in (`<b>`). */
export const List: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="space-y-2.5 pl-1">
    {items.map((item, i) => (
      <li key={i} className="flex gap-3 text-[15px] sm:text-base leading-7 text-ink-muted [&_b]:font-semibold [&_b]:text-ink">
        <span aria-hidden="true" className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-500" />
        <span className="min-w-0">{item}</span>
      </li>
    ))}
  </ul>
);

/** A highlighted note, for points a reader should not miss. */
export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-xl border border-line bg-brand-soft/60 px-4 py-3 text-sm leading-6 text-ink">{children}</div>
);

/**
 * A business detail from Admin → Settings (`GET /api/legal/info`). While it loads, a quiet bar
 * holds its place; a detail not filled in yet shows its [placeholder], marked so it is easy to spot.
 */
export const Info: React.FC<{ k: LegalInfoKey }> = ({ k }) => {
  const { details, loading } = useLegalDetails();
  const value = details?.[k]?.trim();
  if (value) return <>{value}</>;
  if (loading) {
    return <span aria-hidden="true" className="skeleton-shimmer inline-block h-[1em] w-32 max-w-full rounded align-middle" />;
  }
  return (
    <span className="rounded-md border border-dashed border-warning-line bg-warning-soft px-1.5 py-0.5 text-[0.9em] font-medium text-warning-ink">
      {LEGAL_PLACEHOLDERS[k]}
    </span>
  );
};

const docLinkClass = 'font-semibold text-brand-ink underline decoration-brand-ink/30 underline-offset-4 hover:decoration-brand-ink';

/** Inline link to the other legal page, or to a section of this one (`#id`, scrolled to in place). */
export const DocLink: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => {
  if (!to.startsWith('#')) {
    return (
      <Link to={to} className={docLinkClass}>
        {children}
      </Link>
    );
  }
  const id = to.slice(1);
  const onClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(window.history.state, '', to);
    target.focus({ preventScroll: true });
  };
  return (
    <a href={to} onClick={onClick} className={docLinkClass}>
      {children}
    </a>
  );
};

/** The contact and Grievance Officer card used at the end of both documents. */
export const ContactCard: React.FC = () => (
  <div className="grid gap-4 sm:grid-cols-2">
    <dl className="rounded-2xl border border-line bg-page p-4 space-y-2 text-sm">
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Customer support</dt>
      <dd className="text-ink">
        Email: <Info k="supportEmail" />
      </dd>
      <dd className="text-ink">
        Phone: <Info k="supportPhone" />
      </dd>
      <dd className="text-ink-muted">
        <Info k="legalEntityName" />, <Info k="registeredAddress" />
      </dd>
    </dl>
    <dl className="rounded-2xl border border-line bg-page p-4 space-y-2 text-sm">
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Grievance Officer</dt>
      <dd className="text-ink">
        <Info k="grievanceOfficerName" />, <Info k="grievanceOfficerDesignation" />
      </dd>
      <dd className="text-ink">
        Email: <Info k="grievanceOfficerEmail" />
      </dd>
      <dd className="text-ink">
        Phone: <Info k="grievanceOfficerPhone" />
      </dd>
      <dd className="text-ink-muted">
        Address: <Info k="registeredAddress" />
      </dd>
    </dl>
  </div>
);
