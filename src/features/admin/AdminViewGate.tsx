import React, { useEffect } from 'react';
import { useQueries, type UseQueryOptions } from '@tanstack/react-query';
import { PortalPageSkeleton } from '../../components/feedback/Skeletons';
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

/** Loads the given lists; true while any is still pending. A list that could not load shows the banner. */
function useListsPending(names: ListName[]) {
  const { reportApiError } = useAdmin();
  const { pending, error } = useQueries({
    queries: names.flatMap((name) => LISTS[name]()),
    combine: (results) => ({
      pending: results.some((q) => q.isPending),
      error: results.find((q) => q.data === undefined && q.error)?.error ?? null,
    }),
  });

  useEffect(() => {
    const message = adminLoadErrorMessage(error);
    if (message) reportApiError(message);
  }, [error, reportApiError]);
  return pending;
}

/** Shows the screen once its own lists are loaded (or failed: the banner says so), not every admin list. */
export const AdminViewGate: React.FC<{ view: AdminViewType; children: React.ReactNode }> = ({ view, children }) => {
  const { startBadges } = useAdmin();
  const pending = useListsPending(VIEW_LISTS[view] ?? []);
  useEffect(() => {
    if (!pending) startBadges();
  }, [pending, startBadges]);

  // A list that failed is no longer pending, so the screen opens with the banner above it.
  return pending ? <PortalPageSkeleton /> : <>{children}</>;
};

/** The same wait for one part of a screen: shows `fallback` until its lists are loaded (or failed). */
export const AdminListsGate: React.FC<{ lists: ListName[]; fallback: React.ReactNode; children: React.ReactNode }> = ({
  lists,
  fallback,
  children,
}) => (useListsPending(lists) ? <>{fallback}</> : <>{children}</>);
