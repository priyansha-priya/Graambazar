import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Clock, IndianRupee, LogIn, MapPin, Power, RefreshCw, ShieldCheck, Store, Truck } from 'lucide-react';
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
    <div className="space-y-6 text-left animate-fade-in">
      {/* Store header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant={store.isPaused ? 'error' : 'success'} dot>
              {store.isPaused ? 'Paused' : 'Live & accepting orders'}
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

        <div className="flex flex-col items-start gap-1 md:items-end">
          <button
            type="button"
            onClick={() => void togglePause()}
            disabled={pausing}
            aria-pressed={store.isPaused}
            className={`flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer shadow-xs disabled:opacity-60 ${
              store.isPaused ? 'bg-error-fill text-white hover:bg-error-fill/90' : 'bg-brand text-white hover:bg-brand-hover'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            <span>{pausing ? 'Saving…' : store.isPaused ? 'Resume store' : 'Pause store'}</span>
          </button>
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
            className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 font-semibold cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
          </button>
        </div>
      )}

      {/* Figures from the store's real orders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Orders needing action"
          value={figure(`${stats.needingAction} ${stats.needingAction === 1 ? 'order' : 'orders'}`)}
          icon={<Clock className="w-5 h-5" />}
          badgeText={stats.newOrders > 0 ? `${stats.newOrders} new` : undefined}
          helperText="New and in progress"
        />
        <KPICard
          title="Delivered today"
          value={figure(formatINR(stats.deliveredTodayPaise))}
          icon={<IndianRupee className="w-5 h-5" />}
          helperText={`${stats.deliveredToday} ${stats.deliveredToday === 1 ? 'order' : 'orders'} completed today`}
        />
        <KPICard
          title="Cash on delivery to collect"
          value={figure(formatINR(stats.codToCollectPaise))}
          icon={<Truck className="w-5 h-5" />}
          helperText={`${stats.outForDelivery} ${stats.outForDelivery === 1 ? 'order' : 'orders'} out for delivery`}
        />
        <KPICard
          title="Delivery runners"
          value={`${runners.length} ${runners.length === 1 ? 'runner' : 'runners'}`}
          icon={<Store className="w-5 h-5" />}
          helperText={`${runners.filter((r) => r.isAvailable).length} available now`}
        />
      </div>

      {/* Shortcuts */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Live orders</h2>
          <p className="text-xs text-slate-300 mt-0.5">Accept new orders, prepare and pack them, and hand them to your runners.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onOpenAnalytics && (
            <Button
              variant="outline"
              size="md"
              className="text-white border-slate-600 hover:bg-slate-700 hover:text-white"
              leftIcon={<BarChart3 className="w-4 h-4" />}
              onClick={onOpenAnalytics}
            >
              Store Analytics
            </Button>
          )}
          <Button variant="secondary" size="md" leftIcon={<Truck className="w-4 h-4" />} onClick={onOpenDispatch}>
            Manage Runners ({runners.length})
          </Button>
          <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />} onClick={onOpenTerminal}>
            Open Order Terminal ({stats.newOrders})
          </Button>
        </div>
      </div>
    </div>
  );
};
