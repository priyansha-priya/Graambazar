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
  pending_applications: FileWarning,
  pending_seller_kyc: ShieldCheck,
  pending_products: Package,
  pending_refunds: RotateCcw,
  failed_payments: AlertCircle,
  open_disputes: Headphones,
  pending_settlements: Wallet,
  flagged_reviews: MessageSquareWarning,
};

const ALERT_TONE: Record<PendingAdminAlertItem['severity'], { icon: string; count: string }> = {
  CRITICAL: { icon: 'bg-error-soft text-error-ink', count: 'text-error-ink' },
  WARNING: { icon: 'bg-warning-soft text-warning-ink', count: 'text-warning-ink' },
  INFO: { icon: 'bg-info-soft text-info-ink', count: 'text-info-ink' },
};

/** "Needs attention": one tile per admin queue, open queues first; a tile opens its screen. */
export const PendingAdminActionsWidget: React.FC<PendingAdminActionsWidgetProps> = ({
  alerts,
  onNavigate,
}) => {
  const openQueues = alerts.filter((a) => a.count > 0).length;

  return (
    <section aria-labelledby="needs-attention-title" className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="needs-attention-title" className="text-sm font-bold text-ink">
          Needs attention
        </h2>
        <span className="text-xs text-ink-muted">
          {openQueues > 0 ? `${openQueues} of ${alerts.length} queues open` : 'All queues are clear'}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {alerts.map((alert) => {
          const Icon = ALERT_ICON_MAP[alert.id] || AlertTriangle;
          const tone =
            alert.count > 0
              ? ALERT_TONE[alert.severity]
              : { icon: 'bg-surface-muted text-ink-subtle', count: 'text-ink-muted' };
          return (
            <button
              key={alert.id}
              type="button"
              onClick={() => onNavigate(alert.targetView)}
              aria-label={`${alert.title}: ${alert.count}`}
              className="min-h-11 text-left p-3 rounded-2xl border border-line bg-card shadow-xs hover:border-line-strong transition-colors cursor-pointer flex flex-col gap-1.5"
            >
              <span className="flex items-center justify-between gap-2">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${tone.icon}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className={`text-xl font-bold tabular-nums ${tone.count}`}>{alert.count}</span>
              </span>
              <span className="text-xs font-semibold text-ink leading-snug">{alert.title}</span>
              <span className="hidden md:block text-xs text-ink-muted leading-snug line-clamp-2">
                {alert.description}
              </span>
            </button>
          );
        })}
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
    tone: 'bg-surface-muted text-ink-muted',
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
            className={`min-h-8 pointer-coarse:min-h-11 px-3 rounded-full text-xs font-semibold border cursor-pointer ${
              categoryFilter === cat.key
                ? 'bg-brand text-on-brand border-brand'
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
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${style.tone}`}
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
                    <p className="text-xs text-ink-muted mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                    <p className="text-xs text-ink-muted mt-1">
                      By <span className="font-semibold text-ink-muted">{item.actor}</span>
                    </p>
                  </div>
                </div>

                <span className="text-xs font-medium text-ink-muted whitespace-nowrap shrink-0 mt-0.5">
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
