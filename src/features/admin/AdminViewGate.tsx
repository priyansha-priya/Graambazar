import React, { useEffect } from 'react';
import { useQueries, type UseQueryOptions } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { PortalPageSkeleton } from '../../components/feedback/Skeletons';
import { Button } from '../../components/ui/Button';
import { adminLoadErrorMessage, useAdmin } from '../../contexts/AdminContext';
import type { AdminViewType } from '../../components/layout/AdminSidebar';
import { adminOrdersQuery } from './queries/adminOrdersQuery';
import { adminProductsQuery } from './queries/adminProductsQuery';
import { adminApplicationsQuery, adminSellersQuery } from './queries/adminPartnersQuery';
import { adminCustomersQuery } from './queries/adminCustomersQuery';
import { adminFinanceQuery } from './queries/adminFinanceQuery';
import { catalogCategoriesQuery, catalogMastersQuery } from './queries/catalogMastersQuery';
import { engagementQuery } from './queries/engagementQuery';
import { adminAuditLogsQuery, adminCoverageQuery, adminFleetQuery } from './queries/adminOpsQuery';
import { adminSummaryQuery } from './queries/adminSummaryQuery';

/** Mixed data types in one list: the gate reads only loading and error, never the data. */
const opts = (...options: unknown[]) => options as UseQueryOptions[];

/** The query each admin data hook reads (useCatalogMasters reads two). */
const LISTS = {
  orders: () => opts(adminOrdersQuery(true)),
  products: () => opts(adminProductsQuery(true)),
  sellers: () => opts(adminSellersQuery(true)),
  applications: () => opts(adminApplicationsQuery(true)),
  customers: () => opts(adminCustomersQuery(true)),
  finance: () => opts(adminFinanceQuery(true)),
  coverage: () => opts(adminCoverageQuery(true)),
  fleet: () => opts(adminFleetQuery(true)),
  audit: () => opts(adminAuditLogsQuery(true)),
  masters: () => opts(catalogMastersQuery(), catalogCategoriesQuery()),
  engagement: () => opts(engagementQuery(true)),
  summary: () => opts(adminSummaryQuery(true)),
};
export type ListName = keyof typeof LISTS;

/**
 * The lists each screen reads, its child components included (the screens assume them loaded).
 * A screen that is not listed waits for nothing. Keep in step when a screen starts using a new hook.
 */
const VIEW_LISTS: Partial<Record<AdminViewType, ListName[]>> = {
  // The figures come from the summary; the row-based parts wait in DashboardDetails (DASHBOARD_DETAIL_LISTS).
  DASHBOARD: ['summary'],
  ANALYTICS: ['products', 'sellers', 'customers', 'coverage'],
  VERTICALS: ['sellers', 'masters'],
  MASTER_CATEGORIES: ['products', 'masters'],
  MASTER_BRANDS: ['products', 'masters'],
  MASTER_UNITS: ['masters'],
  MASTER_ATTRIBUTES: ['masters'],
  MASTER_VARIANTS: ['masters'],
  MASTER_ADDONS: ['masters'],
  MASTER_AVAILABILITY: ['products', 'masters'],
  PRODUCTS: ['products', 'sellers', 'masters'],
  APPLICATIONS: ['applications', 'masters'],
  SELLERS: ['orders', 'sellers', 'finance', 'coverage', 'masters', 'products', 'audit', 'engagement'],
  SAFETY_QUALITY: ['sellers'],
  CUSTOMERS: ['customers', 'orders', 'finance', 'coverage', 'audit', 'engagement'],
  SELLER_COVERAGE: ['coverage'],
  ORDERS: ['orders', 'masters', 'engagement'],
  DELIVERY_FLEET: ['fleet'],
  OFFERS: ['finance', 'masters'],
  CMS_BANNERS: ['sellers', 'coverage', 'masters', 'engagement'],
  REVIEWS: ['engagement'],
  BROADCASTS: ['engagement'],
  PAYOUTS: ['orders', 'finance'],
  FEE_RULES: ['finance', 'masters'],
  POLICIES_TAX: ['finance', 'masters'],
  SUPPORT: ['engagement'],
  SETTINGS: ['masters', 'engagement'],
  AUDIT_LOGS: ['audit'],
};

/**
 * Loads the given lists. `failed` is the message for a list that could not load (never for 401 / 403,
 * which keep their own handling); `retry` reloads only the lists that failed.
 */
function useLists(names: ListName[]) {
  return useQueries({
    queries: names.flatMap((name) => LISTS[name]()),
    combine: (results) => {
      const broken = results.filter((q) => q.data === undefined && q.error);
      return {
        pending: results.some((q) => q.isPending),
        failed: adminLoadErrorMessage(broken[0]?.error),
        retrying: broken.some((q) => q.isFetching),
        retry: () => broken.forEach((q) => void q.refetch()),
      };
    },
  });
}

/** In place of a screen (or part of one) whose lists could not load: says so, with a retry. */
const ListsLoadError: React.FC<{ message: string; retrying: boolean; onRetry: () => void }> = ({
  message,
  retrying,
  onRetry,
}) => (
  <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card p-8 text-center shadow-xs">
    <AlertTriangle className="h-6 w-6 text-error-ink" aria-hidden="true" />
    <div>
      <p className="text-base font-bold text-ink">This page could not load</p>
      <p className="mt-1 text-sm text-ink-muted">{message}</p>
    </div>
    <Button variant="secondary" onClick={onRetry} isLoading={retrying}>
      Retry
    </Button>
  </div>
);

/** Shows the screen once its own lists are loaded, not every admin list; an error card if one failed. */
export const AdminViewGate: React.FC<{ view: AdminViewType; children: React.ReactNode }> = ({ view, children }) => {
  const { startBadges } = useAdmin();
  const { pending, failed, retrying, retry } = useLists(VIEW_LISTS[view] ?? []);
  useEffect(() => {
    if (!pending) startBadges();
  }, [pending, startBadges]);

  if (pending) return <PortalPageSkeleton />;
  // Never open a screen on a list that failed: it would say "No orders yet" instead of the error.
  if (failed) return <ListsLoadError message={failed} retrying={retrying} onRetry={retry} />;
  return <>{children}</>;
};

/** The same wait for one part of a screen: shows `fallback` until its lists are loaded, an error card if one failed. */
export const AdminListsGate: React.FC<{ lists: ListName[]; fallback: React.ReactNode; children: React.ReactNode }> = ({
  lists,
  fallback,
  children,
}) => {
  const { pending, failed, retrying, retry } = useLists(lists);
  if (pending) return <>{fallback}</>;
  if (failed) return <ListsLoadError message={failed} retrying={retrying} onRetry={retry} />;
  return <>{children}</>;
};
