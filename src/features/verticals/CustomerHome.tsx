import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import { PageSkeleton } from '../../components/feedback/Skeletons';
import { useLocation } from '../../contexts/LocationContext';
import type { PublicVertical } from '../../types/verticals';
import type { HomePage } from '../../routing/routes';
import { Button } from '../../components/ui/Button';
import { QuickCommerceView } from '../quick/QuickCommerceView';
import { fetchVerticals, isAbort } from './verticalApi';
import { VerticalTabs, verticalIcon } from './VerticalTabs';
import { VerticalShopList } from './VerticalShopList';
import { CartBar } from '../cart/CartBar';

interface CustomerHomeProps {
  /** The chosen vertical id; null or an unknown id falls back to the first tab. */
  activeVerticalId: string | null;
  /** The page inside the tab, from the URL (shop menu, quick category / search). */
  page: HomePage;
  onSelectVertical: (id: string) => void;
  /** Called with the first tab when the chosen one is not offered here. */
  onFallbackVertical: (id: string) => void;
  onChooseLocation: () => void;
  onOpenCart: () => void;
}

/** Customer home: section tabs from `GET /api/catalog/verticals`, then the chosen section. */
export const CustomerHome: React.FC<CustomerHomeProps> = ({
  activeVerticalId,
  page,
  onSelectVertical,
  onFallbackVertical,
  onChooseLocation,
  onOpenCart,
}) => {
  const { location } = useLocation();
  const [verticals, setVerticals] = useState<PublicVertical[] | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    fetchVerticals(location, controller.signal)
      .then(setVerticals)
      .catch((err) => {
        if (isAbort(err)) return;
        setError(err instanceof Error ? err.message : 'Unable to load sections right now.');
      });
    return () => controller.abort();
  }, [location, reloadKey]);

  // Keep the parent's choice valid (first tab when nothing or an unknown id was saved).
  const fallbackId = verticals?.[0]?.id;
  const knownId = verticals?.some((v) => v.id === activeVerticalId) ?? false;
  useEffect(() => {
    if (fallbackId && !knownId) onFallbackVertical(fallbackId);
  }, [fallbackId, knownId, onFallbackVertical]);

  if (!verticals) {
    return error ? (
      <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm">
        <div role="alert" className="rounded-2xl bg-error-soft p-4 text-error-ink">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={retry}>
            Retry
          </button>
        </div>
      </div>
    ) : (
      <PageSkeleton />
    );
  }

  if (verticals.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center">
        <h1 className="text-lg font-bold text-ink">No sections are open yet</h1>
        <p className="mt-1 text-sm text-ink-muted">Please check back soon.</p>
      </div>
    );
  }

  const active = verticals.find((v) => v.id === activeVerticalId) ?? verticals[0];

  if (!location) {
    return (
      <>
        <WelcomePanel
          verticals={verticals}
          onChooseLocation={onChooseLocation}
          onPickVertical={(id) => {
            onSelectVertical(id);
            onChooseLocation();
          }}
        />
        {/* A cart kept from before (e.g. after signing out) stays reachable. */}
        <CartBar verticalId={active.id} onOpenCart={onOpenCart} />
      </>
    );
  }

  return (
    <div className="text-left">
      {/* No side padding here: the app's <main> already gives the page its 16 px edge. */}
      <div className="mx-auto max-w-6xl">
        <VerticalTabs verticals={verticals} activeId={active.id} onSelect={onSelectVertical} />
        {error && (
          <p role="alert" className="mt-2 text-xs text-error-ink">
            {error}{' '}
            <button type="button" className="font-semibold underline cursor-pointer" onClick={retry}>
              Retry
            </button>
          </p>
        )}
      </div>

      {active.kind === 'QUICK' ? (
        <div id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${active.id}`}>
          <QuickCommerceView
            vertical={{ id: active.id, name: active.name, kind: 'QUICK' }}
            page={page}
            onChooseLocation={onChooseLocation}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-6xl pt-2 pb-28">
          <VerticalShopList
            key={active.id}
            vertical={active}
            shopSlug={page.kind === 'shop' ? page.shop : null}
            location={location}
            onChooseLocation={onChooseLocation}
          />
        </div>
      )}
      <CartBar verticalId={active.id} onOpenCart={onOpenCart} />
    </div>
  );
};

/** First visit, no address yet: what Tazgo offers, and one way forward (the location picker). */
const WelcomePanel: React.FC<{
  verticals: PublicVertical[];
  onChooseLocation: () => void;
  onPickVertical: (id: string) => void;
}> = ({ verticals, onChooseLocation, onPickVertical }) => (
  <div className="mx-auto max-w-3xl space-y-6 pt-2 text-left">
    <section className="rounded-3xl bg-brand-soft px-5 py-6 sm:px-8 sm:py-8">
      <MapPin className="h-7 w-7 text-brand-ink" aria-hidden="true" />
      <h1 className="mt-3 text-2xl font-extrabold leading-tight text-ink">Where should we deliver?</h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Set your address to see the shops and stores that deliver to you.
      </p>
      <Button variant="primary" size="lg" className="mt-5 w-full sm:w-auto" onClick={onChooseLocation}>
        Set delivery location
      </Button>
    </section>
    <section aria-labelledby="welcome-sections">
      <h2 id="welcome-sections" className="text-lg font-bold text-ink">
        What you can order
      </h2>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {verticals.map((vertical) => {
          const Icon = verticalIcon(vertical);
          return (
            <li key={vertical.id}>
              <button
                type="button"
                onClick={() => onPickVertical(vertical.id)}
                // h-full: cards in a row match the tallest one.
                className="flex h-full min-h-16 w-full items-center gap-3 rounded-2xl border border-line bg-card p-3 text-left cursor-pointer transition-[background-color,scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-surface-muted active:scale-[0.98]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">
                    {vertical.name}
                    {vertical.hindiName && <span className="ml-1.5 text-sm font-normal text-ink-muted">{vertical.hindiName}</span>}
                  </span>
                  {vertical.description && <span className="mt-0.5 block text-sm text-ink-muted line-clamp-2">{vertical.description}</span>}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  </div>
);
