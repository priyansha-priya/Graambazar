import React, { useEffect, useMemo, useState } from 'react';
import { Bike, Clock, LogIn, MapPin, Phone, RefreshCw, Store } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { Button } from '../../components/ui/Button';
import { StorePicker } from './StorePicker';
import { Modal } from '../../components/ui/Modal';
import { OrderListSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { formatOrderTime, paymentMethodLabel } from '../orders/orderDisplay';
import { sellerOrderGroup, type SellerAction, type SellerOrder, type SellerOrderGroup } from '../../types/sellerOrders';
import { BecomePartnerButton } from '../partnerSignup/BecomePartnerButton';

const TABS: Array<{ key: SellerOrderGroup; label: string }> = [
  { key: 'NEW', label: 'New' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'READY', label: 'Ready / on the way' },
  { key: 'DONE', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

/** Live orders queue for the shop's real orders. Buttons come from the server (`nextActions`). */
export const SellerOrdersTerminal: React.FC<{ onRequireAuth?: () => void }> = ({ onRequireAuth }) => {
  const { authUser, authLoading } = useAuth();
  const { storesLoading, store, orders, ordersLoading, error, lastUpdated, refresh } = useSellerOrders();
  const [tab, setTab] = useState<SellerOrderGroup>('NEW');
  const [refreshing, setRefreshing] = useState(false);

  const grouped = useMemo(() => {
    const groups: Record<SellerOrderGroup, SellerOrder[]> = { NEW: [], IN_PROGRESS: [], READY: [], DONE: [], CANCELLED: [] };
    for (const order of orders) groups[sellerOrderGroup(order.status)].push(order);
    // New orders oldest first (accept them in order); the rest newest first, as served.
    groups.NEW.reverse();
    return groups;
  }, [orders]);

  if (!authUser && !authLoading) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <LogIn className="mx-auto h-8 w-8 text-brand-ink" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">Sign in as the shop owner</h1>
        <p className="mt-1 text-sm text-ink-muted">Your store's live orders appear here.</p>
        {onRequireAuth && (
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        )}
      </section>
    );
  }

  if (storesLoading || authLoading) return <OrderListSkeleton label="Loading orders…" />;

  if (!store) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <Store className="mx-auto h-8 w-8 text-ink-subtle" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">No store on this account</h1>
        <p className="mt-1 text-sm text-ink-muted">This account does not manage a store on Tazgo yet.</p>
        <p className="mt-3 text-sm text-ink-muted">Have a shop? Register it to sell on Tazgo.</p>
        <BecomePartnerButton className="mt-3" />
      </section>
    );
  }

  const shown = grouped[tab];
  const reload = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <section className="space-y-4 text-left" aria-label="Live orders">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-card p-4">
        <StorePicker caption="Live orders" />
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          {lastUpdated && <span>Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>}
          <button
            type="button"
            onClick={() => void reload()}
            disabled={refreshing}
            className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 font-semibold text-brand-ink cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
          </button>
        </div>
      </header>

      <div role="tablist" aria-label="Order groups" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold cursor-pointer ${
              tab === key ? 'border-brand bg-brand text-white' : 'border-line bg-card text-ink'
            }`}
          >
            {label}
            <span
              className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                key === 'NEW' && grouped.NEW.length && tab !== key ? 'bg-error-fill text-white' : tab === key ? 'bg-white/25' : 'bg-surface-muted'
              }`}
            >
              {grouped[key].length}
            </span>
          </button>
        ))}
      </div>

      {ordersLoading ? (
        <OrderListSkeleton count={3} label="Loading orders…" />
      ) : error && !orders.length ? (
        <div role="alert" className="rounded-2xl bg-error-soft p-4 text-sm text-error-ink">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-line bg-card p-6 text-center text-sm text-ink-muted">
          {tab === 'NEW' ? 'No new orders right now. New orders appear here automatically.' : 'Nothing here yet.'}
        </p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {shown.map((order) => (
            <li key={order.id}>
              <SellerOrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const SellerOrderCard: React.FC<{ order: SellerOrder }> = ({ order }) => {
  const { act } = useSellerOrders();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState<SellerAction | null>(null);
  const address = order.deliveryAddress;

  const run = async (action: SellerAction, reason?: string) => {
    if (busy) return;
    setBusy(action.status);
    setError('');
    try {
      await act(order.orderNumber, action.status, reason);
      setAsking(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update this order.');
    } finally {
      setBusy(null);
    }
  };

  const stopped = order.progress?.find((s) => s.state === 'stopped');
  const primary = order.nextActions.filter((a) => a.tone === 'primary');
  const danger = order.nextActions.filter((a) => a.tone === 'danger');

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-ink">{order.orderNumber}</p>
          <p className="text-xs text-ink-muted">
            {formatOrderTime(order.createdAt)} · {order.vertical === 'QUICK' ? 'Quick' : order.vertical.charAt(0) + order.vertical.slice(1).toLowerCase()} ·{' '}
            {order.fulfilmentMode === 'PICKUP' ? 'Pickup' : 'Delivery'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-bold text-ink-muted">{order.statusLabel}</span>
      </div>

      <AcceptTimer order={order} />

      <div className="mt-3 space-y-1.5 text-sm">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="font-semibold text-ink">{order.customerName}</span>
          <a href={`tel:+91${order.customerPhone}`} className="inline-flex items-center gap-1 font-semibold text-brand-ink">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" /> {order.customerPhone}
          </a>
        </p>
        {order.fulfilmentMode === 'DELIVERY' ? (
          <p className="flex gap-1.5 text-ink">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
            <span>
              {[address?.addressLine, address?.landmark, address?.city, address?.pincode].filter(Boolean).join(', ')}
              {typeof order.deliveryDistanceKm === 'number' && (
                <span className="ml-1 inline-flex items-center gap-0.5 text-xs text-ink-muted">
                  <Bike className="h-3 w-3" aria-hidden="true" /> {order.deliveryDistanceKm.toFixed(1)} km
                </span>
              )}
            </span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-ink">
            <Store className="h-4 w-4 text-brand-ink" aria-hidden="true" /> Customer picks up from the shop
          </p>
        )}
        {order.deliveryNote && <p className="rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs text-warning-ink">Note: {order.deliveryNote}</p>}
      </div>

      <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
        {order.items.map((item) => {
          const detail = [item.variantLabel, ...item.selectedOptions.map((o) => o.optionLabel)].filter(Boolean).join(', ');
          return (
            <li key={item.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-semibold">{item.requestedQuantity} ×</span> {item.productName}
                {detail && <span className="block text-xs text-ink-muted">{detail}</span>}
                {item.customerNote && <span className="block text-xs italic text-warning-ink">“{item.customerNote}”</span>}
              </span>
              <span className="shrink-0 tabular-nums text-ink">{formatINR(item.lineTotalPaise)}</span>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 flex justify-between text-sm">
        <span className="text-ink-muted">{paymentMethodLabel(order.paymentMethod)}</span>
        <span className="font-bold tabular-nums text-ink">{formatINR(order.totalPaise)}</span>
      </p>

      {stopped && (
        <p className="mt-2 rounded-lg bg-error-soft p-2 text-xs text-error-ink">
          {order.cancellation?.cancelledBy === 'CUSTOMER' ? 'Cancelled by the customer' : stopped.label}
          {stopped.reason ? ` · “${stopped.reason}”` : ''}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-error-ink">
          {error}
        </p>
      )}

      {(primary.length > 0 || danger.length > 0) && (
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          {primary.map((action) => (
            <Button
              key={action.status}
              variant="primary"
              className="min-h-[44px] flex-1"
              isLoading={busy === action.status}
              disabled={Boolean(busy)}
              onClick={() => void run(action)}
            >
              {action.label}
            </Button>
          ))}
          {danger.map((action) => (
            <Button
              key={action.status}
              variant="outline"
              className="min-h-[44px] border-error-line text-error-ink"
              disabled={Boolean(busy)}
              onClick={() => setAsking(action)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}

      {asking && (
        <ReasonDialog
          action={asking}
          orderNumber={order.orderNumber}
          busy={busy === asking.status}
          error={error}
          onCancel={() => setAsking(null)}
          onConfirm={(reason) => void run(asking, reason)}
        />
      )}
    </article>
  );
};

/** Food orders waiting to be accepted: time left before the order lapses. */
const AcceptTimer: React.FC<{ order: SellerOrder }> = ({ order }) => {
  const waiting = sellerOrderGroup(order.status) === 'NEW' && Boolean(order.acceptDeadlineAt);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);
  if (!waiting || !order.acceptDeadlineAt) return null;
  const left = Math.max(0, new Date(order.acceptDeadlineAt).getTime() - now);
  const urgent = left < 60_000;
  return (
    <p
      className={`mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold ${
        urgent ? 'bg-error-soft text-error-ink' : 'bg-warning-soft text-warning-ink'
      }`}
    >
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      {left > 0
        ? `Accept within ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`
        : 'Acceptance time is over'}
    </p>
  );
};

/** Asks for the reason an action needs (`needsReason`); the customer sees it. */
export const ReasonDialog: React.FC<{
  action: SellerAction;
  orderNumber: string;
  busy: boolean;
  /** The last failure of this action, shown inside the dialog (the card is behind it). */
  error?: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}> = ({ action, orderNumber, busy, error, onCancel, onConfirm }) => {
  const [reason, setReason] = useState('');
  const valid = reason.trim().length >= 3;
  return (
    <Modal
      isOpen
      onClose={() => !busy && onCancel()}
      title={`${action.label}: ${orderNumber}`}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" disabled={busy} onClick={onCancel}>
            Back
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-error-fill hover:bg-error-fill/90"
            isLoading={busy}
            disabled={!valid}
            onClick={() => onConfirm(reason)}
          >
            {action.label}
          </Button>
        </div>
      }
    >
      <label className="block text-sm font-medium text-ink">
        Reason (the customer sees this)
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={250}
          rows={3}
          className="mt-1 w-full rounded-lg border border-line px-3 py-2"
          placeholder="e.g. Item out of stock"
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error-ink">
          {error}
        </p>
      )}
    </Modal>
  );
};
