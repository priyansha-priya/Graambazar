import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { Bike, Clock, MapPin, Search, Star, Store, X } from 'lucide-react';
import { ShopListSkeleton } from '../../components/feedback/Skeletons';
import { formatLocation, type LocationContextValue } from '../../contexts/LocationContext';
import type { PublicShop, PublicVertical } from '../../types/verticals';
import { Button } from '../../components/ui/Button';
import { fetchVerticalShops, isAbort } from './verticalApi';
import { verticalIcon } from './VerticalTabs';
import { ShopMenuView } from './ShopMenuView';
import { homePath, shopPath, type ReturnState } from '../../routing/routes';

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  RESTAURANT: 'Restaurant',
  HOTEL: 'Hotel',
  DHABA: 'Dhaba',
  BAKERY: 'Bakery',
  SNACKS: 'Snacks',
  KIRANA: 'Kirana',
  HARDWARE_STORE: 'Hardware',
  ELECTRONICS_DEALER: 'Electronics',
  CLOTHING_STORE: 'Clothing',
  FURNITURE_SHOP: 'Furniture',
  AGRI_KENDRA: 'Agri Kendra',
  MULTI_CATEGORY: 'Multi-category',
};

const businessTypeLabel = (type: string) => BUSINESS_TYPE_LABELS[type] ?? type;
const distanceLabel = (km: number | null | undefined) =>
  typeof km === 'number' ? `${km < 10 ? km.toFixed(1) : Math.round(km)} km` : null;

interface VerticalShopListProps {
  vertical: PublicVertical;
  /** The shop whose menu is open (`/t/:vertical/shop/:shop`), or null for the list. */
  shopSlug: string | null;
  location: LocationContextValue;
  onChooseLocation: () => void;
}

export const VerticalShopList: React.FC<VerticalShopListProps> = ({ vertical, shopSlug, location, onChooseLocation }) => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const listPath = homePath(vertical.id);
  const [shops, setShops] = useState<PublicShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSearch('');
    fetchVerticalShops(location, vertical.id, controller.signal)
      .then((list) => setShops(list))
      .catch((err) => {
        if (isAbort(err)) return;
        setShops([]);
        setError(err instanceof Error ? err.message : 'Unable to load shops right now.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [location, vertical.id, reloadKey]);

  const visibleShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter((shop) =>
      [shop.name, shop.description, shop.locality, shop.city, businessTypeLabel(shop.businessType)]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(q))
    );
  }, [shops, search]);

  // A shop opened from the list goes back to it (history back); opened from a link, Back shows the list.
  const openShop = (shop: PublicShop) =>
    navigate(shopPath(vertical.id, shop.id), { state: { from: listPath } satisfies ReturnState });
  const backToList = () => {
    if ((routerLocation.state as ReturnState | null)?.from === listPath) navigate(-1);
    else navigate(listPath, { replace: true });
  };

  if (shopSlug) {
    const shop = shops.find((s) => s.id === shopSlug);
    return (
      <div id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${vertical.id}`}>
        {shop ? (
          <ShopMenuView vertical={vertical} shop={shop} onBack={backToList} />
        ) : loading ? (
          <ShopListSkeleton />
        ) : (
          <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-6 text-center">
            <Store className="mx-auto h-8 w-8 text-brand-ink" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-bold text-ink">{error ? 'Unable to load this shop' : 'This shop isn’t available here'}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {error || `It doesn’t deliver to ${formatLocation(location, 'short')} right now, or the link is old.`}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {error && (
                <Button variant="outline" onClick={retry}>
                  Retry
                </Button>
              )}
              <Button variant="primary" onClick={backToList}>
                See {vertical.name.toLowerCase()} shops
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const Icon = verticalIcon(vertical);
  const locationText = formatLocation(location, 'short');

  return (
    <section id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${vertical.id}`} className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-ink">{vertical.name}</h1>
            {vertical.description && <p className="line-clamp-2 text-xs text-ink-muted">{vertical.description}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={onChooseLocation}
          className="flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border border-line bg-page px-3 py-2 text-left text-sm cursor-pointer hover:border-brand/40"
        >
          <MapPin className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Delivering to</span>
            <span className="block truncate font-semibold text-ink">{locationText}</span>
          </span>
          <span className="pl-1 text-xs font-bold text-brand-ink">Change</span>
        </button>
      </header>

      {!loading && !error && shops.length > 0 && (
        <label className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5">
          <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <input
            aria-label={`Search ${vertical.name} shops`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${vertical.name.toLowerCase()} shops`}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      )}

      {loading && <ShopListSkeleton />}

      {!loading && error && (
        <div role="alert" className="rounded-2xl bg-error-soft p-4 text-sm text-error-ink">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && shops.length === 0 && (
        <div className="rounded-2xl border border-warning-line bg-warning-soft p-6 text-center">
          <Store className="mx-auto h-8 w-8 text-warning-ink" aria-hidden="true" />
          <h2 className="mt-2 font-bold text-ink">No {vertical.name.toLowerCase()} shops deliver here yet</h2>
          <p className="mt-1 text-sm text-ink-muted">{vertical.reason || 'Try another address or pincode.'}</p>
          <Button variant="outline" className="mt-3" onClick={onChooseLocation}>
            Change location
          </Button>
        </div>
      )}

      {!loading && !error && shops.length > 0 && (
        <>
          <p className="text-sm font-semibold text-ink-muted">
            {visibleShops.length} of {shops.length} {shops.length === 1 ? 'shop delivers' : 'shops deliver'} to you
          </p>
          {visibleShops.length === 0 ? (
            <p className="rounded-2xl bg-card p-5 text-sm text-ink-muted">No shops match “{search.trim()}”.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {visibleShops.map((shop) => (
                <li key={shop.id}>
                  <ShopCard shop={shop} onOpen={() => openShop(shop)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

    </section>
  );
};

const ShopCard: React.FC<{ shop: PublicShop; onOpen: () => void }> = ({ shop, onOpen }) => {
  const distance = distanceLabel(shop.delivery?.distanceKm);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 rounded-2xl border border-line bg-card p-3.5 text-left shadow-xs transition-colors hover:border-brand/50 cursor-pointer"
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-base font-bold text-warning-ink"
      >
        {shop.logoInitials}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="truncate font-bold text-ink">{shop.name}</span>
          {shop.reviewCount > 0 && (
            <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-ink">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {shop.rating.toFixed(1)}
              <span className="sr-only"> stars from {shop.reviewCount} reviews</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-xs text-ink-muted">
          {businessTypeLabel(shop.businessType)} · {[shop.locality, shop.city].filter(Boolean).join(', ')}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          {shop.isPaused ? (
            <span className="rounded-full bg-error-soft px-2 py-0.5 text-error-ink">Not taking orders now</span>
          ) : (
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-brand-ink">Delivers to you</span>
          )}
          {distance && (
            <span className="flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-ink-muted">
              <Bike className="h-3 w-3" aria-hidden="true" /> {distance}
            </span>
          )}
          {shop.openingHours && (
            <span className="flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-ink-muted">
              <Clock className="h-3 w-3" aria-hidden="true" /> {shop.openingHours}
            </span>
          )}
        </span>
      </span>
    </button>
  );
};
