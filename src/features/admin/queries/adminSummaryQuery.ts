import { queryOptions, useQuery } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES } from '../../../contexts/AdminContext';
import type { AdminRole } from '../../../types/admin';
import type { FinanceOverviewMetrics } from '../components/finance/financeHelpers';

/** The dashboard counts and totals from `GET /api/admin/summary` (every row; money in paise). */
export type AdminSummary = {
  orders: { total: number; today: number; inProgress: number; cancelled: number; completed: number; gmvPaise: number };
  customers: { total: number; active: number };
  partners: { total: number; active: number; kycPending: number; food: number; foodFssaiVerified: number };
  applications: { inReview: number; open: number };
  products: { total: number; active: number; pendingReview: number };
  finance: FinanceOverviewMetrics;
  support: { open: number };
  reviews: { flagged: number };
  sections: { live: number; serviceAreasActive: number; serviceAreasTotal: number };
  verticals: Array<{ id: string; name: string; isEnabled: boolean; orders: number; gmvPaise: number; products: number; partners: number; activePartners: number }>;
  generatedAt: string;
};

/**
 * One small request instead of the full lists. Always stale, so every visit to the dashboard
 * refreshes it in the background (it is one cheap query) while the last figures stay on screen.
 */
export const adminSummaryQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminSummary,
    queryFn: () => apiGet<{ summary: AdminSummary }>('/api/admin/summary', 'Unable to load the dashboard.').then((d) => d.summary),
    enabled,
    staleTime: 0,
  });

/** The summary once loaded (AdminViewGate holds the dashboard until then). */
export function useAdminSummary() {
  const { dbProfile } = useAuth();
  return useQuery(adminSummaryQuery(ADMIN_ROLES.includes(dbProfile?.role as AdminRole))).data;
}
