import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import type { LocationContextValue } from '../../contexts/LocationContext';
import type { QuickItem } from '../../types/quick';
import { locationQuery } from '../verticals/verticalApi';

/** `GET /api/search` (backend `src/db/search.ts`). */
export interface SearchShop {
  id: string;
  name: string;
  /** The section the shop opens in (never QUICK). */
  vertical: string;
  verticalName: string;
  locality?: string;
  isPaused: boolean;
}

export interface SearchItem {
  productId: string;
  name: string;
  hindiName?: string;
  imageUrl?: string;
  /** The cheapest size that can be bought when `hasSizes`. */
  pricePaise: number;
  mrpPaise: number;
  hasSizes: boolean;
  inStock: boolean;
  vertical: string;
  shop: { id: string; name: string; isPaused: boolean };
}

export interface SearchResult {
  query: string;
  quick:
    | { serviceable: true; store: { id: string; name: string; etaMinutes: number }; items: QuickItem[] }
    | { serviceable: false; store: null; reason?: string; items: [] };
  shops: SearchShop[];
  items: SearchItem[];
}

export const MIN_SEARCH_LETTERS = 2;

/** Searches once the term has 2+ letters and a location is chosen; keeps the last results while typing. */
export function useSearch(term: string, location: LocationContextValue | null) {
  const q = term.trim();
  const params = locationQuery(location);
  const locationParams = params.toString();
  const enabled = q.length >= MIN_SEARCH_LETTERS && Boolean(location?.pincode);
  params.set('q', q);
  return useQuery({
    queryKey: queryKeys.search(locationParams, q),
    queryFn: () => apiGet<SearchResult>(`/api/search?${params.toString()}`, 'Search is not working right now.'),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}
