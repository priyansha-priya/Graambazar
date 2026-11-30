import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { useLocation } from '../../contexts/LocationContext';
import type { PublicVertical } from '../../types/verticals';
import { Button } from '../../components/ui/Button';
import { QuickCommerceView } from '../quick/QuickCommerceView';
import { CartBar } from '../cart/CartBar';
import { fetchVerticals, isAbort } from './verticalApi';
import { VerticalTabs } from './VerticalTabs';
import { VerticalShopList } from './VerticalShopList';

interface CustomerHomeProps {
  /** The chosen vertical id; null or an unknown id falls back to the first tab. */
  activeVerticalId: string | null;
  onSelectVertical: (id: string) => void;
  onChooseLocation: () => void;
  onOpenCart: () => void;
}

/** Customer home: section tabs from `GET /api/catalog/verticals`, then the chosen section. */
export const CustomerHome: React.FC<CustomerHomeProps> = ({
  activeVerticalId,
  onSelectVertical,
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
    if (fallbackId && !knownId) onSelectVertical(fallbackId);
  }, [fallbackId, knownId, onSelectVertical]);

  if (!verticals) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-[#6B7280]">
        {error ? (
          <div role="alert" className="rounded-2xl bg-red-50 p-4 text-red-800">
            {error}
            <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={retry}>
              Retry
            </button>
          </div>
        ) : (
          <p className="flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading sections…
          </p>
        )}
      </div>
    );
  }

  if (verticals.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center">
        <h1 className="text-lg font-bold text-[#1F2937]">No sections are open yet</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Please check back soon.</p>
      </div>
    );
  }

  const active = verticals.find((v) => v.id === activeVerticalId) ?? verticals[0];

  return (
    <div className="animate-fade-in text-left">
      <div className="mx-auto max-w-6xl px-4 pt-4">
        <VerticalTabs verticals={verticals} activeId={active.id} onSelect={onSelectVertical} />
        {error && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {error}{' '}
            <button type="button" className="font-semibold underline cursor-pointer" onClick={retry}>
              Retry
            </button>
          </p>
        )}
      </div>

      <CartBar verticalId={active.id} onOpenCart={onOpenCart} />

      {active.kind === 'QUICK' ? (
        <div id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${active.id}`}>
          <QuickCommerceView
            vertical={{ id: active.id, name: active.name, kind: 'QUICK' }}
            onChooseLocation={onChooseLocation}
            onOpenCart={onOpenCart}
          />
        </div>
      ) : location ? (
        <div className="mx-auto max-w-6xl px-4 py-5 pb-28">
          <VerticalShopList key={active.id} vertical={active} location={location} onChooseLocation={onChooseLocation} />
        </div>
      ) : (
        <div id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${active.id}`} className="mx-auto max-w-xl p-6 text-center">
          <MapPin className="mx-auto h-8 w-8 text-[#218838]" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-[#1F2937]">Choose your delivery location</h1>
          <p className="mt-2 text-sm text-[#6B7280]">Enter a pincode to see {active.name.toLowerCase()} shops that deliver to you.</p>
          <Button variant="primary" className="mt-4" onClick={onChooseLocation}>
            Choose location
          </Button>
        </div>
      )}
    </div>
  );
};
