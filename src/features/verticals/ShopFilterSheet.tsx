import React from 'react';
import { X } from 'lucide-react';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import type { PublicShop } from '../../types/verticals';

export type ShopSort = 'NEAREST' | 'RATING' | 'MIN_ORDER';
export interface ShopFilters {
  sort: ShopSort;
  takingOrders: boolean;
  rated4: boolean;
  pickup: boolean;
}

export const DEFAULT_SHOP_FILTERS: ShopFilters = { sort: 'NEAREST', takingOrders: false, rated4: false, pickup: false };

export const SORT_LABELS: Record<ShopSort, string> = {
  NEAREST: 'Nearest',
  RATING: 'Top rated',
  MIN_ORDER: 'Lowest minimum order',
};

export const FILTER_LABELS: Record<Exclude<keyof ShopFilters, 'sort'>, string> = {
  takingOrders: 'Taking orders now',
  rated4: 'Rated 4+',
  pickup: 'Pickup available',
};

/** How many choices differ from the defaults (the badge on the button). */
export const activeFilterCount = (filters: ShopFilters) =>
  Number(filters.sort !== 'NEAREST') + Number(filters.takingOrders) + Number(filters.rated4) + Number(filters.pickup);

/**
 * The shops that pass the filters, in the chosen order. The server already lists them nearest
 * first, so "Nearest" keeps its order; the other sorts are stable on top of it.
 */
export function applyShopFilters(shops: PublicShop[], filters: ShopFilters): PublicShop[] {
  const kept = shops.filter(
    (shop) =>
      (!filters.takingOrders || !shop.isPaused) &&
      (!filters.rated4 || (shop.reviewCount > 0 && shop.rating >= 4)) &&
      (!filters.pickup || shop.fulfilmentModes.includes('PICKUP'))
  );
  if (filters.sort === 'RATING') {
    // Shops with reviews first, best rated first.
    return [...kept].sort((a, b) => Number(b.reviewCount > 0) - Number(a.reviewCount > 0) || b.rating - a.rating);
  }
  if (filters.sort === 'MIN_ORDER') return [...kept].sort((a, b) => a.minimumOrderPaise - b.minimumOrderPaise);
  return kept;
}

/** Bottom sheet (dialog from 640 px): sort and filter the shop list. Changes apply at once. */
export const ShopFilterSheet: React.FC<{
  filters: ShopFilters;
  onChange: (filters: ShopFilters) => void;
  resultCount: number;
  onClose: () => void;
}> = ({ filters, onChange, resultCount, onClose }) => (
  <Sheet onClose={onClose} label="Sort and filter shops" className="max-h-[90dvh] overflow-y-auto overscroll-contain">
    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
      <h2 className="text-lg font-bold text-ink">Sort & filter</h2>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>
    </div>

    <div className="space-y-5 px-5 py-4">
      <fieldset>
        <legend className="text-sm font-bold text-ink">Sort by</legend>
        <div className="mt-2 space-y-1">
          {(Object.keys(SORT_LABELS) as ShopSort[]).map((sort) => (
            <label key={sort} className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-sm text-ink hover:bg-surface-muted cursor-pointer">
              <input
                type="radio"
                name="shop-sort"
                checked={filters.sort === sort}
                onChange={() => onChange({ ...filters, sort })}
                className="h-4 w-4 accent-brand"
              />
              {SORT_LABELS[sort]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-bold text-ink">Show only</legend>
        <div className="mt-2 space-y-1">
          {(Object.keys(FILTER_LABELS) as (keyof typeof FILTER_LABELS)[]).map((key) => (
            <label key={key} className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-sm text-ink hover:bg-surface-muted cursor-pointer">
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={() => onChange({ ...filters, [key]: !filters[key] })}
                className="h-4 w-4 accent-brand"
              />
              {FILTER_LABELS[key]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>

    <div className="flex gap-2 border-t border-line px-5 py-3">
      {/* Never disabled: a button that disables itself on click drops focus out of the dialog. */}
      <Button variant="outline" className="flex-1" onClick={() => onChange(DEFAULT_SHOP_FILTERS)}>
        Clear all
      </Button>
      <Button variant="primary" className="flex-1" onClick={onClose}>
        Show {resultCount} {resultCount === 1 ? 'shop' : 'shops'}
      </Button>
    </div>
  </Sheet>
);
