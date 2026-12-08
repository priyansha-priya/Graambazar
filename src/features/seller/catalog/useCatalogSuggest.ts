import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';

/** A Tazgo catalog item the partner can add with its shared name, photo and details. */
export interface CatalogSuggestion {
  id: string;
  name: string;
  hindiName: string | null;
  description: string | null;
  verticalId: string;
  categorySlug: string;
  categoryName: string;
  unitId: string;
  packSizeLabel: string;
  dietType: 'VEG' | 'NON_VEG' | 'EGG' | null;
  imageUrl: string | null;
  searchKeywords: string[];
  /** The store already sells it. */
  alreadyListed: boolean;
}

/** The text after the partner stops typing for `ms`. */
function useSettled(value: string, ms = 250) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** `GET /api/seller/:code/catalog-suggest`: catalog items like `text` in the store's section. */
export function useCatalogSuggest(storeId: string, vertical: string, text: string, enabled: boolean) {
  const q = useSettled(text.replace(/\s+/g, ' ').trim().toLowerCase());
  const on = enabled && Boolean(storeId) && q.length >= 2;
  const query = useQuery({
    queryKey: queryKeys.catalogSuggest(storeId, vertical, q),
    queryFn: () =>
      apiGet<{ items: CatalogSuggestion[] }>(
        `/api/seller/${encodeURIComponent(storeId)}/catalog-suggest?q=${encodeURIComponent(q)}&vertical=${encodeURIComponent(vertical)}`,
        'Unable to search the catalog.',
      ).then((r) => r.items),
    enabled: on,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  return { items: on ? (query.data ?? []) : [], loading: on && query.isFetching };
}
