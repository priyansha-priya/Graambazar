import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ChevronDown, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useQuery } from '@tanstack/react-query';
import { LegalDetailsContext, lastUpdatedOf, legalInfoQuery, PRIVACY_POLICY_PATH, TERMS_PATH } from './legalInfo';
import type { LegalDocument } from './legalText';
import { LegalLinks } from './LegalLinks';

interface LegalPageProps {
  doc: LegalDocument;
  kind: 'privacy' | 'terms';
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sets the tab title and meta description while the page is open, then puts the old ones back. */
function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = meta?.content;
    document.title = `${title} · Tazgo`;
    if (meta) meta.content = description;
    return () => {
      document.title = previousTitle;
      if (meta && previousDescription !== undefined) meta.content = previousDescription;
    };
  }, [title, description]);
}

/** The id of the section whose heading was last scrolled past (for the contents list). */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // The current section is the last one whose heading has reached the line under the sticky
      // header; at the very bottom of the page it is the last section.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) current = id;
      }
      setActive(atBottom ? ids[ids.length - 1] : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ids]);
  return [active, setActive] as const;
}

/**
 * Shared layout of the Privacy Policy and Terms & Conditions: brand bar, title with the last-updated
 * date, a contents list (sticky beside the text from 1024 px, a collapsible list above it on smaller
 * screens), numbered sections with anchors, and a back-to-top button. Public: no sign-in needed.
 */
export const LegalPage: React.FC<LegalPageProps> = ({ doc, kind }) => {
  usePageMeta(doc.title, doc.description);
  const legal = useQuery(legalInfoQuery);
  const legalContext = useMemo(() => ({ details: legal.data, loading: legal.isPending }), [legal.data, legal.isPending]);
  const updated = lastUpdatedOf(legal.data);
  const ids = useRef(doc.sections.map((s) => s.id)).current;
  const [active, setActive] = useActiveSection(ids);
  const [showTop, setShowTop] = useState(false);
  const mobileToc = useRef<HTMLDetailsElement>(null);
  const sideToc = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Keep the current entry visible inside the sticky contents list (it scrolls on its own).
    const box = sideToc.current;
    const link = box?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (!box || !link) return;
    const top = link.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top < box.scrollTop + 32) box.scrollTop = Math.max(0, top - 32);
    else if (top + link.offsetHeight > box.scrollTop + box.clientHeight - 32) box.scrollTop = top + link.offsetHeight - box.clientHeight + 32;
  }, [active]);

  useEffect(() => {
    // Opening the page (or following a link to it) starts at its top, or at the section in the address.
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const target = hash ? document.getElementById(hash) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [kind]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goTo = (id: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    // Close the phone contents list first: it sits above the text, so closing it moves the target.
    if (mobileToc.current) mobileToc.current.open = false;
    target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(window.history.state, '', `#${id}`);
    setActive(id);
    // Move focus to the section so keyboard and screen-reader users land where they asked.
    target.focus({ preventScroll: true });
  };

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    window.history.replaceState(window.history.state, '', window.location.pathname);
  };

  const other = kind === 'privacy' ? { to: TERMS_PATH, label: 'Terms & Conditions' } : { to: PRIVACY_POLICY_PATH, label: 'Privacy Policy' };
  const Icon = kind === 'privacy' ? ShieldCheck : FileText;

  const tocLinks = (
    <ol className="space-y-0.5">
      {doc.sections.map((section, index) => {
        const current = active === section.id;
        return (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={goTo(section.id)}
              aria-current={current ? 'location' : undefined}
              className={`group flex min-h-10 items-start gap-2.5 rounded-lg border-l-2 py-2 pl-3 pr-2 text-sm leading-5 transition-colors duration-[var(--tz-dur-fast)] ${
                current
                  ? 'border-brand-ink bg-brand-soft font-semibold text-brand-ink'
                  : 'border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <span className={`w-6 shrink-0 whitespace-nowrap tabular-nums ${current ? 'text-brand-ink' : 'text-ink-subtle'}`}>{index + 1}.</span>
              <span className="min-w-0">{section.title}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <LegalDetailsContext.Provider value={legalContext}>
      <div className="min-h-screen bg-page text-ink">
        <a
          href="#legal-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-card focus:px-4 focus:py-2 focus:shadow-lg"
        >
          Skip to content
        </a>

        <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link to="/" className="-ml-1 flex min-h-11 items-center rounded-xl px-1" aria-label="Tazgo home">
              <BrandLogo size={26} alt="" />
            </Link>
            <nav aria-label="Legal pages" className="flex items-center gap-1 text-sm">
              <Link
                to={other.to}
                className="flex min-h-11 items-center rounded-xl px-3 font-semibold text-brand-ink transition-colors duration-[var(--tz-dur-fast)] hover:bg-brand-soft"
              >
                {other.label}
              </Link>
              <Link
                to="/"
                className="hidden min-h-11 items-center rounded-xl px-3 font-semibold text-ink-muted transition-colors duration-[var(--tz-dur-fast)] hover:bg-surface-muted hover:text-ink sm:flex"
              >
                Back to Tazgo
              </Link>
            </nav>
          </div>
        </header>

        {/* Title band: indigo with a saffron accent in light mode; the tokens keep it calm in dark mode. */}
        <div className="border-b border-line bg-card">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-ink">
              <Icon className="h-4 w-4" aria-hidden="true" />
              Legal
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{doc.title}</h1>
            <div className="mt-3 h-1 w-14 rounded-full bg-saffron-500" aria-hidden="true" />
            <p className="mt-4 text-sm text-ink-muted">
              Last updated:{' '}
              {legal.isPending ? (
                <span aria-hidden="true" className="skeleton-shimmer inline-block h-[1em] w-32 rounded align-middle" />
              ) : (
                <time dateTime={updated.iso} className="font-semibold text-ink">
                  {updated.label}
                </time>
              )}
            </p>
            <div className="mt-5 max-w-3xl space-y-3">{doc.intro}</div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:py-12">
          {/* Contents: sticky beside the text on large screens. */}
          <aside className="hidden lg:block" aria-label="Contents">
            <div ref={sideToc} className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-4 pr-1">
              <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-ink-subtle">On this page</p>
              {tocLinks}
            </div>
          </aside>

          <div className="min-w-0">
            {/* Contents: collapsible on phones and tablets. */}
            <details ref={mobileToc} className="group mb-8 rounded-2xl border border-line bg-card shadow-xs lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>On this page · {doc.sections.length} sections</span>
                <ChevronDown
                  className="h-4 w-4 text-ink-muted transition-transform duration-[var(--tz-dur-base)] ease-[var(--tz-ease-out)] group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <nav aria-label="Contents" className="max-h-[60vh] overflow-y-auto border-t border-line px-2 py-2">
                {tocLinks}
              </nav>
            </details>

            <main id="legal-content" className="max-w-3xl space-y-12">
              {doc.sections.map((section, index) => (
                <section key={section.id} aria-labelledby={section.id} className="space-y-4">
                  <div className="group/heading flex items-baseline gap-3">
                    <span aria-hidden="true" className="text-base font-bold tabular-nums text-brand-ink sm:text-lg">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h2 id={section.id} tabIndex={-1} className="min-w-0 scroll-mt-24 text-xl font-bold leading-snug text-ink outline-none sm:text-2xl">
                      {section.title}
                    </h2>
                    <a
                      href={`#${section.id}`}
                      onClick={goTo(section.id)}
                      aria-label={`Link to ${section.title}`}
                      className="text-base text-ink-subtle opacity-0 transition-opacity duration-[var(--tz-dur-fast)] hover:text-brand-ink focus-visible:opacity-100 group-hover/heading:opacity-100 pointer-coarse:hidden"
                    >
                      #
                    </a>
                  </div>
                  <div className="space-y-4">{section.body}</div>
                </section>
              ))}
            </main>

            <footer className="mt-16 max-w-3xl border-t border-line pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              <LegalLinks />
              <p className="mt-2 text-xs text-ink-subtle">
                © {new Date().getFullYear()} Tazgo. This document was last updated on {updated.label}.
              </p>
            </footer>
          </div>
        </div>

        <button
          type="button"
          onClick={backToTop}
          aria-label="Back to top"
          tabIndex={showTop ? 0 : -1}
          aria-hidden={!showTop}
          className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-on-brand shadow-lg transition-[opacity,translate] duration-[var(--tz-dur-base)] ease-[var(--tz-ease-out)] active:scale-[0.97] sm:right-6 ${
            showTop ? 'opacity-100 translate-y-0' : 'pointer-events-none translate-y-3 opacity-0'
          }`}
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </LegalDetailsContext.Provider>
  );
};
