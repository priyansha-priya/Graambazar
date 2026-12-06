import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, BellRing, Bike, Clock, IndianRupee, LogIn, MapPin, Power, RefreshCw, ShieldCheck, Store, Truck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSeller } from '../../contexts/SellerContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { formatINR } from '../../utils/currency';
import { KPICard } from '../../components/data-display/KPICard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { OrderListSkeleton } from '../../components/feedback/Skeletons';
import { StorePicker } from './StorePicker';
import { sellerOrderGroup, type SellerOrder } from '../../types/sellerOrders';
import { BecomePartnerButton } from '../partnerSignup/BecomePartnerButton';

export interface SellerDashboardViewProps {
  onOpenTerminal: () => void;
  onOpenDispatch: () => void;
  onOpenAnalytics?: () => void;
  onRequireAuth?: () => void;
}

const isToday = (iso: string | undefined) => {
  if (!iso) return false;
  const date = new Date(iso);
  const now = new Date();
  return date.toDateString() === now.toDateString();
};

/** When the order was completed (the server's progress step), else its last update. */
const completedAt = (order: SellerOrder) =>
  order.progress.find((step) => step.status === 'completed')?.at ?? order.updatedAt;

/** Display figures from the store's real orders (totals are the server's order totals). */
function summarize(orders: SellerOrder[]) {
  const needingAction = orders.filter((o) => ['NEW', 'IN_PROGRESS'].includes(sellerOrderGroup(o.status)));
  const newOrders = orders.filter((o) => sellerOrderGroup(o.status) === 'NEW');
  const deliveredToday = orders.filter((o) => o.status === 'completed' && isToday(completedAt(o)));
  const outForDelivery = orders.filter((o) => o.status === 'out_for_delivery');
  const codToCollect = outForDelivery.filter((o) => o.paymentMethod === 'COD' && o.paymentStatus === 'pending');
  const sum = (list: SellerOrder[]) => list.reduce((acc, o) => acc + o.totalPaise, 0);
  return {
    needingAction: needingAction.length,
    newOrders: newOrders.length,
    deliveredToday: deliveredToday.length,
    deliveredTodayPaise: sum(deliveredToday),
    outForDelivery: outForDelivery.length,
    codToCollectPaise: sum(codToCollect),
  };
}

export const SellerDashboardView: React.FC<SellerDashboardViewProps> = ({
  onOpenTerminal,
  onOpenDispatch,
  onOpenAnalytics,
  onRequireAuth,
}) => {
  const { authUser, authLoading } = useAuth();
  const { runners } = useSeller();
  const { storesLoading, store, orders, ordersLoading, error, refresh, setPaused } = useSellerOrders();
  const [pausing, setPausing] = useState(false);
  const [pauseError, setPauseError] = useState('');
  const stats = useMemo(() => summarize(orders), [orders]);

  if (!authUser && !authLoading) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <LogIn className="mx-auto h-8 w-8 text-brand-ink" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">Sign in as the shop owner</h1>
        <p className="mt-1 text-sm text-ink-muted">Your store's dashboard appears here.</p>
        {onRequireAuth && (
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        )}
      </section>
    );
  }

  if (storesLoading || authLoading) return <OrderListSkeleton label="Loading your store…" />;

  if (!store) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <Store className="mx-auto h-8 w-8 text-ink-subtle" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">You don't manage a store yet</h1>
        <p className="mt-1 text-sm text-ink-muted">When a store on Tazgo is linked to this account, its dashboard appears here.</p>
        <p className="mt-3 text-sm text-ink-muted">Have a shop? Register it to sell on Tazgo.</p>
        <BecomePartnerButton className="mt-3" />
      </section>
    );
  }

  const togglePause = async () => {
    setPausing(true);
    setPauseError('');
    try {
      await setPaused(!store.isPaused);
    } catch (err) {
      setPauseError(err instanceof Error ? err.message : 'Unable to change the store status.');
    } finally {
      setPausing(false);
    }
  };

  // The street line often already names the locality ("…, Bavdhan"): don't repeat it.
  const locality =
    store.locality && !store.addressLine.toLowerCase().includes(store.locality.toLowerCase()) ? store.locality : null;
  const place = [store.addressLine, locality, store.city].filter(Boolean).join(', ');
  const loadingFigures = ordersLoading && orders.length === 0;
  const figure = (value: string) => (loadingFigures ? '…' : value);

  return (
    <div className="space-y-5 text-left animate-fade-in">
      {/* Store header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant={store.isPaused ? 'neutral' : 'success'} dot>
              {store.isPaused ? 'Paused' : 'Accepting orders'}
            </Badge>
            {!store.isOwner && (
              <Badge variant="info">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Admin view (support)
              </Badge>
            )}
          </div>
          <StorePicker caption="Store dashboard" />
          <p className="mt-1 flex items-start gap-1 text-xs text-ink-muted">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {place}
              {store.pincode ? ` – ${store.pincode}` : ''}
            </span>
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-1 sm:items-start md:items-end">
          <Button
            variant={store.isPaused ? 'primary' : 'outline'}
            className="min-h-11"
            onClick={() => void togglePause()}
            isLoading={pausing}
            aria-pressed={store.isPaused}
            leftIcon={<Power className="w-4 h-4" aria-hidden="true" />}
          >
            {store.isPaused ? 'Resume store' : 'Pause store'}
          </Button>
          {pauseError && (
            <p role="alert" className="text-xs font-semibold text-error-ink">
              {pauseError}
            </p>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-error-line bg-error-soft p-3 text-sm text-error-ink">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="flex min-h-[40px] items-center gap-1 rounded-xl px-2 font-semibold cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
          </button>
        </div>
      )}

      {/* What needs the partner now: new orders waiting to be accepted come first. */}
      {stats.newOrders > 0 ? (
        <button
          type="button"
          onClick={onOpenTerminal}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-warning-line bg-warning-soft p-4 text-left cursor-pointer transition-[scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] active:scale-[0.99]"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-fill text-white">
              <BellRing className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-warning-ink">
                {stats.newOrders} new {stats.newOrders === 1 ? 'order' : 'orders'} waiting
              </span>
              <span className="block text-sm text-warning-ink/90">Accept them before the timer runs out.</span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-warning-ink">
            Open <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
      ) : (
        !loadingFigures && (
          <p className="flex items-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink-muted">
            <Clock className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            {store.isPaused
              ? 'Your store is paused: customers cannot order until you resume it.'
              : 'No new orders right now. They appear here and on Live Orders as soon as they come in.'}
          </p>
        )
      )}

      {/* Figures from the store's real orders */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KPICard
          size="sm"
          title="Orders needing action"
          value={figure(`${stats.needingAction}`)}
          icon={<Clock className="w-5 h-5" />}
          badgeText={stats.newOrders > 0 ? `${stats.newOrders} new` : undefined}
          helperText="New and in progress"
          onClick={onOpenTerminal}
          actionLabel="Open"
        />
        <KPICard
          size="sm"
          title="Delivered today"
          value={figure(formatINR(stats.deliveredTodayPaise))}
          icon={<IndianRupee className="w-5 h-5" />}
          helperText={`${stats.deliveredToday} ${stats.deliveredToday === 1 ? 'order' : 'orders'} completed`}
        />
        <KPICard
          size="sm"
          title="Cash to collect"
          value={figure(formatINR(stats.codToCollectPaise))}
          icon={<Truck className="w-5 h-5" />}
          helperText={`${stats.outForDelivery} out for delivery`}
        />
        <KPICard
          size="sm"
          title="Delivery runners"
          value={`${runners.length}`}
          icon={<Bike className="w-5 h-5" />}
          helperText={`${runners.filter((r) => r.isAvailable).length} available now`}
          onClick={onOpenDispatch}
          actionLabel="Manage"
        />
      </div>

      {/* Shortcuts: one card, one button style. */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">Run your store</h2>
          <p className="text-sm text-ink-muted mt-0.5">Accept new orders, prepare and pack them, and hand them to your runners.</p>
        </div>
        <div className="flex w-full sm:w-auto shrink-0 flex-col sm:flex-row flex-wrap lg:flex-nowrap gap-2">
          <Button variant="primary" className="min-h-11" rightIcon={<ArrowRight className="w-4 h-4" />} onClick={onOpenTerminal}>
            Open Live Orders
          </Button>
          <Button variant="secondary" className="min-h-11" leftIcon={<Truck className="w-4 h-4" />} onClick={onOpenDispatch}>
            Runners
          </Button>
          {onOpenAnalytics && (
            <Button variant="secondary" className="min-h-11" leftIcon={<BarChart3 className="w-4 h-4" />} onClick={onOpenAnalytics}>
              Analytics
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
