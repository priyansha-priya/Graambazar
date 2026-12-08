import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookCheck } from 'lucide-react';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { CatalogChoice as Choice } from '../queries/useAdminProducts';

interface CatalogMatch {
  id: string;
  name: string;
  categoryName: string;
  imageUrl: string | null;
  exact: boolean;
}

/**
 * What approving does to the Tazgo catalog: add this product as a new catalog item (default), link it
 * to a similar item already there, or leave the catalog alone. A same-name item is picked by default,
 * so the catalog gets no duplicates.
 */
export const CatalogChoice: React.FC<{ productId: string; linked: boolean; value: Choice; onChange: (choice: Choice) => void }> = ({
  productId,
  linked,
  value,
  onChange,
}) => {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.adminCatalogMatches(productId),
    queryFn: () => apiGet<{ catalogItemId: string | null; matches: CatalogMatch[] }>(`/api/admin/products/${encodeURIComponent(productId)}/catalog-matches`),
    enabled: !linked,
    staleTime: 30_000,
  });
  const matches = data?.matches ?? [];
  const exact = matches.find((m) => m.exact);

  // Once the matches arrive, a same-name item becomes the default so approving links instead of duplicating.
  useEffect(() => {
    if (exact) onChange({ action: 'LINK', catalogItemId: exact.id });
  }, [exact?.id]);

  if (linked) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-sm text-success-ink">
        <BookCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> From the Tazgo catalog: name, photo and details are shared.
      </p>
    );
  }

  const option = (key: string, checked: boolean, choice: Choice, label: React.ReactNode, hint?: string) => (
    <label key={key} className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm ${checked ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      <input type="radio" name={`catalog-${productId}`} className="mt-0.5" checked={checked} onChange={() => onChange(choice)} />
      <span className="min-w-0">
        <span className="block font-semibold text-ink [overflow-wrap:anywhere]">{label}</span>
        {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
      </span>
    </label>
  );

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink">On approval</legend>
      {option('add', value.action === 'ADD', { action: 'ADD' }, 'Add to Tazgo catalog', 'Other Partners can pick it while adding a product. Price stays per shop.')}
      {isLoading && <p className="text-xs text-ink-muted">Checking the catalog for similar items…</p>}
      {matches.map((m) =>
        option(
          m.id,
          value.action === 'LINK' && value.catalogItemId === m.id,
          { action: 'LINK', catalogItemId: m.id },
          <>Link to “{m.name}”{m.exact && <span className="ml-1.5 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning-ink">Same name</span>}</>,
          `Already in the catalog · ${m.categoryName}`,
        ),
      )}
      {option('none', value.action === 'NONE', { action: 'NONE' }, 'Keep it for this shop only')}
    </fieldset>
  );
};
