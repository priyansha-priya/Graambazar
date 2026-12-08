import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { UniversalProductRecord } from '../../../types/admin';

/** Fills fields an older or partial record may lack, so screens never meet undefined. */
function withDefaults(p: UniversalProductRecord): UniversalProductRecord {
  return {
    ...p,
    sku: p.sku ?? '',
    moderationStatus: p.moderationStatus ?? 'APPROVED',
    isActive: p.isActive ?? true,
    images: p.images ?? [],
    variants: (p.variants ?? []).map((v) => ({ ...v, sku: v.sku ?? '' })),
  };
}

/**
 * Every product (all partners, every moderation state) from `GET /api/admin/products`. Shared by
 * AdminContext (first-load skeleton, error banner, pending-review count) and useAdminProducts.
 * Only an active admin loads it.
 */
export const adminProductsQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminProducts,
    queryFn: () =>
      apiGet<{ products?: UniversalProductRecord[] }>('/api/admin/products', 'Unable to load products.').then((d) =>
        (d.products ?? []).map(withDefaults)
      ),
    enabled,
  });
