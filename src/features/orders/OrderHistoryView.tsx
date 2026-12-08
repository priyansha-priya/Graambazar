import React, { useState } from 'react';
import { ChevronRight, Download, LogIn, RefreshCw, Store } from 'lucide-react';
import { Tz } from '../../components/ui/TzIcon';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomerOrders } from './useCustomerOrders';
import { Button } from '../../components/ui/Button';
import { BackLink } from '../../components/ui/BackLink';
import { OrderListSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { isActiveOrder, type CustomerOrder } from '../../types/customerOrders';
import { orderStatusTone, formatOrderTime } from './orderDisplay';
import { downloadReceipt, receiptReady } from './receiptDownload';

export interface OrderHistoryViewProps {
  onBackToHome: () => void;
  /** Opens tracking for an order (id or order number). */
  onTrackOrder: (orderKey: string) => void;
  onRequireAuth: () => void;
}

/** "My Orders": the signed-in customer's real orders, active first. */
export const OrderHistoryView: React.FC<OrderHistoryViewProps> = ({ onBackToHome, onTrackOrder, onRequireAuth }) => {
  const { authUser, authLoading } = useAuth();
  const { activeOrders, pastOrders, loading, error, refresh } = useCustomerOrders();
  const [tab, setTab] = useState<'ACTIVE' | 'PAST'>(activeOrders.length || !pastOrders.length ? 'ACTIVE' : 'PAST');
  const [refreshing, setRefreshing] = useState(false);
  const shown = tab === 'ACTIVE' ? activeOrders : pastOrders;

  const reload = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <div className="mx-auto max-w-2xl text-left">
      <BackLink onClick={onBackToHome}>Back to shopping</BackLink>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">My orders</h1>
        {authUser && (
          <button
            type="button"
            onClick={() => void reload()}
            disabled={refreshing}
            className="-mr-2 flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand-ink cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-brand-soft disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" /> Refresh
          </button>
        )}
      </div>

      {!authUser && !authLoading ? (
        <section className="mt-6 rounded-2xl border border-line bg-card p-6 text-center shadow-xs">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft">
            <LogIn className="h-7 w-7 text-brand-ink" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-bold text-ink">Sign in to see your orders</h2>
          <p className="mt-1 text-sm text-ink-muted">Your orders and their live status appear here.</p>
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        </section>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-surface-muted p-1" role="tablist" aria-label="Order groups">
            {([
              ['ACTIVE', 'Active', activeOrders.length],
              ['PAST', 'Past', pastOrders.length],
            ] as const).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold cursor-pointer transition-colors duration-[var(--tz-dur-fast)] ${
                  tab === key ? 'bg-card text-brand-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
                <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-xs leading-none tabular-nums">{count}</span>
              </button>
            ))}
          </div>

          <div className="mt-4">
            {loading || authLoading ? (
              <OrderListSkeleton />
            ) : error && !shown.length ? (
              <div role="alert" className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-error-soft p-4 text-sm text-error-ink">
                {error}
                <button type="button" className="min-h-11 font-semibold underline underline-offset-2 cursor-pointer" onClick={() => void reload()}>
                  Retry
                </button>
              </div>
            ) : shown.length === 0 ? (
              <div className="rounded-2xl border border-line bg-card p-6 text-center shadow-xs">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-muted">
                  <Tz.Package className="h-7 w-7 text-ink-subtle" />
                </span>
                <p className="mt-3 font-semibold text-ink">{tab === 'ACTIVE' ? 'No active orders' : 'No past orders yet'}</p>
                <Button variant="outline" className="mt-4" onClick={onBackToHome}>
                  Start shopping
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {shown.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} onOpen={() => onTrackOrder(order.orderNumber)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
};

const OrderCard: React.FC<{ order: CustomerOrder; onOpen: () => void }> = ({ order, onOpen }) => {
  const itemCount = order.items.length;
  const preview = order.items
    .slice(0, 2)
    .map((i) => `${i.productName} × ${i.requestedQuantity}`)
    .join(', ');
  const active = isActiveOrder(order);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const getReceipt = async () => {
    if (receiptBusy) return;
    setReceiptBusy(true);
    setReceiptError('');
    try {
      await downloadReceipt(order.orderNumber);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : 'Could not download the receipt.');
    } finally {
      setReceiptBusy(false);
    }
  };
  // The whole card opens the order (the button's ::after covers it); the Receipt link sits above it.
  return (
    <div className="relative rounded-2xl border border-line bg-card p-4 text-left shadow-xs transition-[border-color,translate,scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] motion-safe:hover:-translate-y-0.5 hover:border-brand/50 has-[>button:active]:scale-[0.99]">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${order.sellerName}, ${order.orderNumber}, ${order.statusLabel}`}
        className="absolute inset-0 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-bold text-ink">
            <Store className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
            <span className="truncate">{order.sellerName}</span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            <span className="break-all font-mono tabular-nums">{order.orderNumber}</span> · {formatOrderTime(order.createdAt)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${orderStatusTone(order)}`}>{order.statusLabel}</span>
      </div>
      <p className="mt-2.5 line-clamp-1 text-sm text-ink">
        {preview}
        {itemCount > 2 ? ` +${itemCount - 2} more` : ''}
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="font-bold tabular-nums text-ink">{formatINR(order.totalPaise)}</span>
        <span className="flex items-center gap-3">
          {receiptReady(order.status) && (
            <button
              type="button"
              onClick={() => void getReceipt()}
              disabled={receiptBusy}
              className="relative z-10 inline-flex min-h-11 items-center gap-1 font-semibold text-brand-ink underline-offset-2 hover:underline cursor-pointer disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {receiptBusy ? 'Saving…' : 'Receipt'}
            </button>
          )}
          <span className="pointer-events-none flex items-center gap-0.5 font-semibold text-brand-ink">
            {active ? 'Track order' : 'View details'} <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
      </div>
      {receiptError && (
        <p role="alert" className="relative z-10 mt-2 text-xs text-error-ink">
          {receiptError}
        </p>
      )}
    </div>
  );
};
