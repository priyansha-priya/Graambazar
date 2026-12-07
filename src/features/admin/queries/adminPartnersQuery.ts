import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { MasterSellerRecord, SellerApplication } from '../../../types/admin';

/**
 * Every partner store (`GET /api/admin/sellers`) and every partner registration
 * (`GET /api/admin/applications`). Shared by AdminContext (first-load skeleton, error banner,
 * pending-applications count) and the hooks in useAdminPartners. Only an active admin loads them.
 */
export const adminSellersQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminSellers,
    queryFn: () =>
      apiGet<{ sellers?: MasterSellerRecord[] }>('/api/admin/sellers', 'Unable to load partners.').then((d) => d.sellers ?? []),
    enabled,
  });

export const adminApplicationsQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminApplications,
    queryFn: () =>
      apiGet<{ applications?: SellerApplication[] }>('/api/admin/applications', 'Unable to load registrations.').then(
        (d) => d.applications ?? []
      ),
    enabled,
  });
