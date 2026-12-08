import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import {
  Bike,
  Clock,
  Cookie,
  CookingPot,
  Croissant,
  Hotel,
  Plug,
  Search,
  Shirt,
  ShoppingBasket,
  SlidersHorizontal,
  Sofa,
  Sprout,
  Star,
  Store,
  UtensilsCrossed,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ShopListSkeleton } from '../../components/feedback/Skeletons';
import { formatLocation, type LocationContextValue } from '../../contexts/LocationContext';
import type { PublicShop, PublicVertical } from '../../types/verticals';
import { Button } from '../../components/ui/Button';
import { fetchVerticalShops, isAbort } from './verticalApi';
import { DeliveryHeader } from './DeliveryHeader';
import { ShopMenuView } from './ShopMenuView';
import {
  activeFilterCount,
  applyShopFilters,
  DEFAULT_SHOP_FILTERS,
  FILTER_LABELS,
  ShopFilterSheet,
  SORT_LABELS,
  type ShopFilters,
} from './ShopFilterSheet';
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

/** The shop tile shows what kind of shop it is (shops have no photo yet), else a plain store. */
const BUSINESS_TYPE_ICONS: Record<string, LucideIcon> = {
  RESTAURANT: UtensilsCrossed,
  HOTEL: Hotel,
  DHABA: CookingPot,
  BAKERY: Croissant,
  SNACKS: Cookie,
  KIRANA: ShoppingBasket,
  HARDWARE_STORE: Wrench,
  ELECTRONICS_DEALER: Plug,
  CLOTHING_STORE: Shirt,
  FURNITURE_SHOP: Sofa,
  AGRI_KENDRA: Sprout,
};
const businessTypeIcon = (type: string): LucideIcon => BUSINESS_TYPE_ICONS[type] ?? Store;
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
  const [filters, setFilters] = useState<ShopFilters>(DEFAULT_SHOP_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSearch('');
    setFilters(DEFAULT_SHOP_FILTERS);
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
    const matching = q
      ? shops.filter((shop) =>
          [shop.name, shop.description, shop.locality, shop.city, businessTypeLabel(shop.businessType)]
            .filter(Boolean)
            .some((text) => String(text).toLowerCase().includes(q))
        )
      : shops;
    return applyShopFilters(matching, filters);
  }, [shops, search, filters]);
  const filterCount = activeFilterCount(filters);
  const filterChips = [
    ...(filters.sort !== 'NEAREST' ? [{ key: 'sort', label: SORT_LABELS[filters.sort], clear: () => setFilters((f) => ({ ...f, sort: 'NEAREST' as const })) }] : []),
    ...(Object.keys(FILTER_LABELS) as (keyof typeof FILTER_LABELS)[])
      .filter((key) => filters[key])
      .map((key) => ({ key, label: FILTER_LABELS[key], clear: () => setFilters((f) => ({ ...f, [key]: false })) })),
  ];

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


  return (
    <section id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${vertical.id}`} className="space-y-4">
      <h1 className="sr-only">{vertical.name}</h1>
      <DeliveryHeader location={location} onChooseLocation={onChooseLocation} />

      {!loading && !error && shops.length > 0 && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand">
              <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <input
                aria-label={`Search ${vertical.name} shops`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${vertical.name.toLowerCase()} shops`}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
              {search && (
                <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-muted cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
            <button
              ref={filterButtonRef}
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-label={filterCount ? `Sort and filter, ${filterCount} on` : 'Sort and filter'}
              className={`relative flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors duration-[var(--tz-dur-fast)] cursor-pointer ${
                filterCount ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-ink hover:bg-surface-muted'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sort & filter</span>
              {filterCount > 0 && (
                <span aria-hidden="true" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-on-brand">
                  {filterCount}
                </span>
              )}
            </button>
          </div>
          {filterChips.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Active sort and filters">
              {filterChips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => {
                      chip.clear();
                      filterButtonRef.current?.focus(); // the chip goes away
                    }}
                    aria-label={`Remove ${chip.label}`}
                    className="flex min-h-9 items-center gap-1 rounded-full border border-brand bg-brand-soft px-3 text-xs font-semibold text-brand-ink pointer-coarse:min-h-11 cursor-pointer"
                  >
                    {chip.label} <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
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
            <div className="rounded-2xl bg-card p-5 text-sm text-ink-muted">
              {search.trim() ? `No shops match “${search.trim()}”` : 'No shops match these filters'}
              {filterCount > 0 && '. '}
              {filterCount > 0 && (
                <button type="button" onClick={() => {
                    setFilters(DEFAULT_SHOP_FILTERS);
                    filterButtonRef.current?.focus(); // this button goes away
                  }}
                  className="font-semibold text-brand-ink underline cursor-pointer">
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {visibleShops.map((shop) => (
                <li key={shop.id}>
                  <ShopCard shop={shop} onOpen={() => openShop(shop)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {filtersOpen && (
        <ShopFilterSheet filters={filters} onChange={setFilters} resultCount={visibleShops.length} onClose={() => setFiltersOpen(false)} />
      )}
    </section>
  );
};

const ShopCard: React.FC<{ shop: PublicShop; onOpen: () => void }> = ({ shop, onOpen }) => {
  const distance = distanceLabel(shop.delivery?.distanceKm);
  const ShopIcon = businessTypeIcon(shop.businessType);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full items-start gap-3 rounded-2xl border border-line bg-card p-3.5 text-left shadow-xs transition-[translate,scale,border-color,box-shadow] duration-[var(--tz-dur-base)] ease-[var(--tz-ease-out)] motion-safe:hover:-translate-y-0.5 hover:border-line-strong hover:shadow-sm active:scale-[0.99] cursor-pointer ${
        shop.isPaused ? 'opacity-70' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
      >
        <ShopIcon className="h-7 w-7" strokeWidth={1.75} />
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
        <span className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {shop.isPaused ? (
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-ink-muted">Not taking orders now</span>
          ) : (
            <span className="rounded-full bg-success-soft px-2 py-0.5 text-success-ink">Delivers to you</span>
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
