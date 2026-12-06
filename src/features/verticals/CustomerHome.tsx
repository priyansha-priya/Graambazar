import React, { useCallback, useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { PageSkeleton } from '../../components/feedback/Skeletons';
import { useLocation } from '../../contexts/LocationContext';
import type { PublicVertical } from '../../types/verticals';
import type { HomePage } from '../../routing/routes';
import { Button } from '../../components/ui/Button';
import { QuickCommerceView } from '../quick/QuickCommerceView';
import { fetchVerticals, isAbort } from './verticalApi';
import { VerticalTabs } from './VerticalTabs';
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

  return (
    <div className="animate-fade-in text-left">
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
      ) : location ? (
        <div className="mx-auto max-w-6xl pt-2 pb-28">
          <VerticalShopList
            key={active.id}
            vertical={active}
            shopSlug={page.kind === 'shop' ? page.shop : null}
            location={location}
            onChooseLocation={onChooseLocation}
          />
        </div>
      ) : (
        <div id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${active.id}`} className="mx-auto max-w-xl p-6 text-center">
          <MapPin className="mx-auto h-8 w-8 text-brand-ink" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-ink">Choose your delivery location</h1>
          <p className="mt-2 text-sm text-ink-muted">Enter a pincode to see {active.name.toLowerCase()} shops that deliver to you.</p>
          <Button variant="primary" className="mt-4" onClick={onChooseLocation}>
            Choose location
          </Button>
        </div>
      )}
      <CartBar verticalId={active.id} onOpenCart={onOpenCart} />
    </div>
  );
};
