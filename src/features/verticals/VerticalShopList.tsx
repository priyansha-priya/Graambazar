import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bike, Clock, Loader2, MapPin, Search, ShoppingBag, Star, Store, X } from 'lucide-react';
import type { LocationContextValue } from '../../contexts/LocationContext';
import type { PublicShop, PublicVertical } from '../../types/verticals';
import { Button } from '../../components/ui/Button';
import { formatINR } from '../../utils/currency';
import { fetchVerticalShops, isAbort } from './verticalApi';
import { verticalIcon } from './VerticalTabs';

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
  location: LocationContextValue;
  onChooseLocation: () => void;
}

export const VerticalShopList: React.FC<VerticalShopListProps> = ({ vertical, location, onChooseLocation }) => {
  const [shops, setShops] = useState<PublicShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [openShop, setOpenShop] = useState<PublicShop | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSearch('');
    setOpenShop(null);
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

  const Icon = verticalIcon(vertical);
  const locationText = [location.addressLine || location.city, location.pincode].filter(Boolean).join(', ');

  return (
    <section id="vertical-panel" role="tabpanel" aria-labelledby={`vertical-tab-${vertical.id}`} className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#218838]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[#1F2937]">{vertical.name}</h1>
            {vertical.description && <p className="line-clamp-2 text-xs text-[#6B7280]">{vertical.description}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={onChooseLocation}
          className="flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-left text-sm cursor-pointer hover:border-[#218838]/40"
        >
          <MapPin className="h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">Delivering to</span>
            <span className="block truncate font-semibold text-[#1F2937]">{locationText}</span>
          </span>
          <span className="pl-1 text-xs font-bold text-[#218838]">Change</span>
        </button>
      </header>

      {!loading && !error && shops.length > 0 && (
        <label className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5">
          <Search className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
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

      {loading && (
        <div className="space-y-3" aria-busy="true">
          <p className="flex items-center gap-2 text-sm text-[#6B7280]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Finding shops near you…
          </p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[92px] animate-pulse rounded-2xl border border-[#E5E7EB] bg-white" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && shops.length === 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <Store className="mx-auto h-8 w-8 text-amber-700" aria-hidden="true" />
          <h2 className="mt-2 font-bold text-[#1F2937]">No {vertical.name.toLowerCase()} shops deliver here yet</h2>
          <p className="mt-1 text-sm text-[#6B7280]">{vertical.reason || 'Try another address or pincode.'}</p>
          <Button variant="outline" className="mt-3" onClick={onChooseLocation}>
            Change location
          </Button>
        </div>
      )}

      {!loading && !error && shops.length > 0 && (
        <>
          <p className="text-sm font-semibold text-[#6B7280]">
            {visibleShops.length} of {shops.length} {shops.length === 1 ? 'shop delivers' : 'shops deliver'} to you
          </p>
          {visibleShops.length === 0 ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-[#6B7280]">No shops match “{search.trim()}”.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {visibleShops.map((shop) => (
                <li key={shop.id}>
                  <ShopCard shop={shop} onOpen={() => setOpenShop(shop)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {openShop && <ShopDetailsSheet shop={openShop} vertical={vertical} onClose={() => setOpenShop(null)} />}
    </section>
  );
};

const ShopCard: React.FC<{ shop: PublicShop; onOpen: () => void }> = ({ shop, onOpen }) => {
  const distance = distanceLabel(shop.delivery?.distanceKm);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 text-left shadow-xs transition-colors hover:border-[#218838]/50 cursor-pointer"
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-base font-bold text-[#92400E]"
      >
        {shop.logoInitials}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="truncate font-bold text-[#1F2937]">{shop.name}</span>
          {shop.reviewCount > 0 && (
            <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-[#E8F5E9] px-1.5 py-0.5 text-xs font-bold text-[#176B2C]">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {shop.rating.toFixed(1)}
              <span className="sr-only"> stars from {shop.reviewCount} reviews</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-xs text-[#6B7280]">
          {businessTypeLabel(shop.businessType)} · {[shop.locality, shop.city].filter(Boolean).join(', ')}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          {shop.isPaused ? (
            <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[#991B1B]">Not taking orders now</span>
          ) : (
            <span className="rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[#176B2C]">Delivers to you</span>
          )}
          {distance && (
            <span className="flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">
              <Bike className="h-3 w-3" aria-hidden="true" /> {distance}
            </span>
          )}
          {shop.openingHours && (
            <span className="flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">
              <Clock className="h-3 w-3" aria-hidden="true" /> {shop.openingHours}
            </span>
          )}
        </span>
      </span>
    </button>
  );
};

const ShopDetailsSheet: React.FC<{ shop: PublicShop; vertical: PublicVertical; onClose: () => void }> = ({
  shop,
  vertical,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const distance = distanceLabel(shop.delivery?.distanceKm);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={shop.name}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 text-left sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#1F2937]">{shop.name}</h2>
            <p className="text-sm text-[#6B7280]">{businessTypeLabel(shop.businessType)}</p>
          </div>
          <button type="button" aria-label="Close shop details" onClick={onClose} className="rounded-lg p-1 cursor-pointer hover:bg-[#F1F5F9]">
            <X className="h-5 w-5" />
          </button>
        </div>
        {shop.description && <p className="mt-3 text-sm text-[#374151]">{shop.description}</p>}
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex gap-2">
            <dt className="sr-only">Address</dt>
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
            <dd>{[shop.shopAddress, shop.locality, shop.city, shop.pincode].filter(Boolean).join(', ')}</dd>
          </div>
          {shop.openingHours && (
            <div className="flex gap-2">
              <dt className="sr-only">Opening hours</dt>
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
              <dd>{shop.openingHours}</dd>
            </div>
          )}
          {distance && (
            <div className="flex gap-2">
              <dt className="sr-only">Distance</dt>
              <Bike className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
              <dd>{distance} away</dd>
            </div>
          )}
          {shop.minimumOrderPaise > 0 && (
            <div className="flex gap-2">
              <dt className="sr-only">Minimum order</dt>
              <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
              <dd>Minimum order {formatINR(shop.minimumOrderPaise)}</dd>
            </div>
          )}
        </dl>
        <p className="mt-5 rounded-xl bg-[#F8FAFC] p-3 text-sm text-[#475569]">
          Ordering from {vertical.name} shops is coming soon. Each section will have its own cart and checkout.
        </p>
        <Button variant="primary" className="mt-4 w-full" onClick={onClose}>
          Back to shops
        </Button>
      </section>
    </div>
  );
};
