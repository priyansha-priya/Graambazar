/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { CalendarClock, Clock, IndianRupee, Receipt, Store, UserCheck } from 'lucide-react';
import { useAdminSummary } from './queries/adminSummaryQuery';
import { KPICard } from '../../components/data-display/KPICard';
import { PageHeader } from '../../components/layout/PageHeader';
import { formatINR } from '../../utils/currency';
import { AdminViewType } from '../../components/layout/AdminSidebar';
import { computePendingAdminAlerts } from './components/dashboard/dashboardHelpers';
import { PendingAdminActionsWidget } from './components/dashboard/DashboardAttentionAndActivity';
import {
  DASHBOARD_DETAIL_LISTS,
  DashboardDetails,
  DashboardDetailsSkeleton,
} from './components/dashboard/DashboardDetails';
import { AdminListsGate } from './AdminViewGate';

interface AdminDashboardViewProps {
  onNavigate: (view: AdminViewType) => void;
}

interface DashboardKpiTile {
  label: string;
  value: string | number;
  helper: string;
  badgeText?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  targetView: AdminViewType;
  actionLabel: string;
}

/**
 * The figures come from one summary request (`GET /api/admin/summary`), so they show at once;
 * search, charts, rankings and the activity feed load their lists below without holding them up.
 */
export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const summary = useAdminSummary();

  const pendingAlerts = useMemo(
    () =>
      summary
        ? computePendingAdminAlerts({
            finance: summary.finance,
            pendingSellerKyc: summary.partners.kycPending,
            pendingProductsCount: summary.products.pendingReview,
            openSupportCasesCount: summary.support.open,
            applicationsInReview: summary.applications.inReview,
            flaggedReviewsCount: summary.reviews.flagged,
          })
        : [],
    [summary]
  );

  // AdminViewGate opens the dashboard once the summary is in; a failed load shows the banner.
  if (!summary) return null;

  const { orders, partners, customers, finance } = summary;
  // Same rule as before: payout GMV when there are settlements, else the orders' own totals.
  const totalGmvPaise = finance.gmvPaise > 0 ? finance.gmvPaise : orders.gmvPaise;
  const activeSellerPct = partners.total > 0 ? Math.round((partners.active / partners.total) * 100) : 0;

  // The figures an admin checks first; the rest lives on each screen.
  const keyTiles: DashboardKpiTile[] = [
    {
      label: "Today's orders",
      value: orders.today.toLocaleString('en-IN'),
      helper: `${orders.total.toLocaleString('en-IN')} orders in all`,
      icon: CalendarClock,
      iconBg: 'bg-info-soft text-info',
      targetView: 'ORDERS',
      actionLabel: 'Orders',
    },
    {
      label: 'Orders in progress',
      value: orders.inProgress.toLocaleString('en-IN'),
      helper: `${orders.cancelled.toLocaleString('en-IN')} cancelled or failed`,
      icon: Clock,
      iconBg: 'bg-warning-soft text-warning',
      targetView: 'ORDERS',
      actionLabel: 'Orders',
    },
    {
      label: 'Total GMV',
      value: formatINR(totalGmvPaise),
      helper: 'Gross sales',
      icon: IndianRupee,
      iconBg: 'bg-brand-soft text-brand-ink',
      targetView: 'PAYOUTS',
      actionLabel: 'Finance',
    },
    {
      label: 'Commission revenue',
      value: formatINR(finance.totalCommissionPaise),
      helper: `Net earnings ${formatINR(finance.netPlatformEarningsPaise)}`,
      icon: Receipt,
      iconBg: 'bg-brand-soft text-brand-ink',
      targetView: 'PAYOUTS',
      actionLabel: 'Finance',
    },
    {
      label: 'Active partners',
      value: partners.active.toLocaleString('en-IN'),
      badgeText: `${activeSellerPct}% live`,
      helper: `${partners.total.toLocaleString('en-IN')} registered`,
      icon: Store,
      iconBg: 'bg-success-soft text-success',
      targetView: 'SELLERS',
      actionLabel: 'Partners',
    },
    {
      label: 'Active customers',
      value: customers.active.toLocaleString('en-IN'),
      helper: `${customers.total.toLocaleString('en-IN')} registered`,
      icon: UserCheck,
      iconBg: 'bg-success-soft text-success',
      targetView: 'CUSTOMERS',
      actionLabel: 'Customers',
    },
  ];

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Dashboard"
        description={`${summary.sections.live} live sections · ${summary.sections.serviceAreasActive} active service areas`}
      />

      <PendingAdminActionsWidget alerts={pendingAlerts} onNavigate={onNavigate} />

      <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3">
        {keyTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <KPICard
              key={tile.label}
              title={tile.label}
              value={tile.value}
              badgeText={tile.badgeText}
              helperText={tile.helper}
              icon={<Icon className="w-4 h-4" />}
              iconBgClass={tile.iconBg}
              size="sm"
              onClick={() => onNavigate(tile.targetView)}
              actionLabel={tile.actionLabel}
            />
          );
        })}
      </div>

      <AdminListsGate lists={DASHBOARD_DETAIL_LISTS} fallback={<DashboardDetailsSkeleton />}>
        <DashboardDetails summary={summary} onNavigate={onNavigate} />
      </AdminListsGate>
    </div>
  );
};
