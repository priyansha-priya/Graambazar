/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  CreditCard,
  FileWarning,
  Headphones,
  MessageSquareWarning,
  Package,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { AdminViewType } from '../../../../components/layout/AdminSidebar';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import {
  DashboardActivityCategory,
  DashboardActivityItem,
  DashboardActivityKind,
  PendingAdminAlertItem,
} from './dashboardHelpers';

/* ============================================================================
 * 1. PENDING ACTIONS / ADMIN ATTENTION WIDGET (Section 9)
 * ========================================================================== */

export interface PendingAdminActionsWidgetProps {
  alerts: PendingAdminAlertItem[];
  onNavigate: (view: AdminViewType) => void;
}

const ALERT_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  pending_seller_kyc: FileWarning,
  pending_products: Package,
  pending_refunds: RotateCcw,
  failed_payments: AlertCircle,
  open_disputes: Headphones,
  pending_settlements: Wallet,
  flagged_reviews: MessageSquareWarning,
};

export const PendingAdminActionsWidget: React.FC<PendingAdminActionsWidgetProps> = ({
  alerts,
  onNavigate,
}) => {
  const totalActionItems = alerts.reduce((sum, a) => sum + a.count, 0);
  const activeAlertsCount = alerts.filter((a) => a.count > 0).length;

  return (
    <section className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col justify-between gap-4 h-full">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                totalActionItems > 0
                  ? 'bg-warning-soft text-warning'
                  : 'bg-success-soft text-success'
              }`}
            >
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">
                Pending Actions &amp; Alerts
              </h2>
              <p className="text-xs text-ink-muted">
                {activeAlertsCount > 0
                  ? `${activeAlertsCount} queue${activeAlertsCount > 1 ? 's' : ''} requiring admin attention`
                  : 'All operational queues are clear'}
              </p>
            </div>
          </div>

          <Badge
            variant={totalActionItems > 0 ? 'warning' : 'success'}
            size="sm"
            dot
          >
            {totalActionItems} Open
          </Badge>
        </div>

        <div className="space-y-2">
          {alerts.map((alert) => {
            const Icon = ALERT_ICON_MAP[alert.id] || AlertTriangle;
            const hasPending = alert.count > 0;

            const toneClasses = !hasPending
              ? {
                  row: 'bg-page border-line hover:border-line-strong',
                  icon: 'bg-success-soft text-success',
                  badge: 'neutral' as const,
                }
              : alert.severity === 'CRITICAL'
              ? {
                  row: 'bg-error-soft/40 border-error-line/80 hover:border-error',
                  icon: 'bg-error-soft text-error',
                  badge: 'error' as const,
                }
              : alert.severity === 'WARNING'
              ? {
                  row: 'bg-warning-soft/40 border-warning-line/80 hover:border-warning',
                  icon: 'bg-warning-soft text-warning',
                  badge: 'warning' as const,
                }
              : {
                  row: 'bg-info-soft/40 border-info-line/80 hover:border-info',
                  icon: 'bg-info-soft text-info',
                  badge: 'info' as const,
                };

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onNavigate(alert.targetView)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${toneClasses.row}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${toneClasses.icon}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-ink group-hover:text-brand-ink transition-colors">
                        {alert.title}
                      </p>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-snug mt-0.5 line-clamp-2">
                      {alert.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={toneClasses.badge} size="sm">
                    {alert.count}
                  </Badge>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-subtle group-hover:text-brand-ink group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 2. RECENT PLATFORM ACTIVITY FEED WIDGET (Section 10)
 * ========================================================================== */

export interface RecentActivityFeedWidgetProps {
  activities: DashboardActivityItem[];
  onOpenOrder: (orderId: string) => void;
  onOpenSeller: (sellerId: string) => void;
  onNavigate: (view: AdminViewType) => void;
}

const CATEGORY_FILTERS: { key: 'ALL' | DashboardActivityCategory; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ORDERS', label: 'Orders' },
  { key: 'SELLERS', label: 'Partners' },
  { key: 'FINANCE', label: 'Finance' },
  { key: 'CATALOG', label: 'Products' },
  { key: 'ADMIN', label: 'Admin' },
];

const ACTIVITY_STYLE: Record<
  DashboardActivityKind,
  {
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
    label: string;
    badgeVariant: 'primary' | 'success' | 'warning' | 'info' | 'neutral';
  }
> = {
  ORDER_PLACED: {
    icon: ShoppingBag,
    tone: 'bg-info-soft text-info',
    label: 'Order Placed',
    badgeVariant: 'info',
  },
  ORDER_COMPLETED: {
    icon: CheckCircle2,
    tone: 'bg-success-soft text-success',
    label: 'Order Completed',
    badgeVariant: 'success',
  },
  SELLER_REGISTERED: {
    icon: Store,
    tone: 'bg-warning-soft text-warning',
    label: 'Partner Registered',
    badgeVariant: 'warning',
  },
  SELLER_APPROVED: {
    icon: UserCheck,
    tone: 'bg-success-soft text-success',
    label: 'Partner Approved',
    badgeVariant: 'success',
  },
  PRODUCT_ADDED: {
    icon: Package,
    tone: 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300',
    label: 'Product Added',
    badgeVariant: 'neutral',
  },
  PRODUCT_APPROVED: {
    icon: PackageCheck,
    tone: 'bg-success-soft text-success',
    label: 'Product Approved',
    badgeVariant: 'success',
  },
  PAYMENT_RECEIVED: {
    icon: CreditCard,
    tone: 'bg-success-soft text-success',
    label: 'Payment Received',
    badgeVariant: 'success',
  },
  SETTLEMENT_COMPLETED: {
    icon: Wallet,
    tone: 'bg-info-soft text-info',
    label: 'Settlement Done',
    badgeVariant: 'primary',
  },
  REFUND_PROCESSED: {
    icon: RotateCcw,
    tone: 'bg-warning-soft text-warning',
    label: 'Refund Processed',
    badgeVariant: 'warning',
  },
  ADMIN_ACTION: {
    icon: ShieldCheck,
    tone: 'bg-surface-muted text-ink-muted',
    label: 'Admin Action',
    badgeVariant: 'neutral',
  },
};

const formatActivityTimestamp = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins >= 0 && mins < 1) return 'Just now';
  if (mins >= 1 && mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs >= 1 && hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const RecentActivityFeedWidget: React.FC<RecentActivityFeedWidgetProps> = ({
  activities,
  onOpenOrder,
  onOpenSeller,
  onNavigate,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | DashboardActivityCategory>('ALL');

  const visibleActivities = useMemo(() => {
    const filtered =
      categoryFilter === 'ALL'
        ? activities
        : activities.filter((a) => a.category === categoryFilter);
    return filtered.slice(0, 10);
  }, [activities, categoryFilter]);

  const handleClickActivity = (item: DashboardActivityItem) => {
    if (item.orderId) {
      onOpenOrder(item.orderId);
      return;
    }
    if (item.sellerId) {
      onOpenSeller(item.sellerId);
      return;
    }
    if (item.targetView) {
      onNavigate(item.targetView);
    }
  };

  return (
    <section className="bg-card rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-surface-muted text-ink flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">Recent Platform Activity</h2>
            <p className="text-xs text-ink-muted">
              Chronological events aggregated from orders, partners, products, finance, and audit logs
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onNavigate('AUDIT_LOGS')}
          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
        >
          View Audit Logs
        </Button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {CATEGORY_FILTERS.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategoryFilter(cat.key)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              categoryFilter === cat.key
                ? 'bg-brand text-white border-brand'
                : 'bg-page text-ink-muted border-line hover:border-brand/50 hover:text-ink'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {visibleActivities.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-page border border-dashed border-line text-xs text-ink-muted">
          No platform activity recorded for this category yet.
        </div>
      ) : (
        <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
          {visibleActivities.map((item) => {
            const style = ACTIVITY_STYLE[item.kind];
            const Icon = style.icon;
            const clickable = Boolean(item.orderId || item.sellerId || item.targetView);

            return (
              <button
                key={item.id}
                type="button"
                disabled={!clickable}
                onClick={() => handleClickActivity(item)}
                className={`w-full text-left p-3.5 bg-card transition-colors flex items-start justify-between gap-3 ${
                  clickable ? 'hover:bg-page cursor-pointer group' : 'cursor-default'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.tone}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-ink group-hover:text-brand-ink transition-colors truncate">
                        {item.title}
                      </p>
                      <Badge variant={style.badgeVariant} size="sm">
                        {style.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                    <p className="text-[10px] text-ink-muted mt-1">
                      By <span className="font-semibold text-ink-muted">{item.actor}</span>
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-medium text-ink-muted whitespace-nowrap shrink-0 mt-0.5">
                  {formatActivityTimestamp(item.timestamp)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
