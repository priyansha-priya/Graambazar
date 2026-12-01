import React, { useEffect, useMemo, useState } from 'react';
import { Bike, Clock, LogIn, MapPin, PauseCircle, Phone, RefreshCw, Store } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { OrderListSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { formatOrderTime, paymentMethodLabel } from '../orders/orderDisplay';
import { sellerOrderGroup, type SellerAction, type SellerOrder, type SellerOrderGroup } from '../../types/sellerOrders';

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
  const { stores, storesLoading, store, selectStore, orders, ordersLoading, error, lastUpdated, refresh } = useSellerOrders();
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
      <section className="mx-auto max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        <LogIn className="mx-auto h-8 w-8 text-[#218838]" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-[#1F2937]">Sign in as the shop owner</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Your store's live orders appear here.</p>
        {onRequireAuth && (
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        )}
      </section>
    );
  }

  if (storesLoading || authLoading) return <OrderListSkeleton />;

  if (!store) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        <Store className="mx-auto h-8 w-8 text-[#9CA3AF]" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-[#1F2937]">No store on this account</h1>
        <p className="mt-1 text-sm text-[#6B7280]">This account does not manage a store on Tazgo yet.</p>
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
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Live orders</p>
          {stores.length > 1 ? (
            <label className="mt-1 block">
              <span className="sr-only">Store</span>
              <select
                value={store.id}
                onChange={(event) => selectStore(event.target.value)}
                className="max-w-full rounded-lg border border-[#E5E7EB] bg-white px-2 py-1.5 text-base font-bold text-[#1F2937]"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.city}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <h1 className="truncate text-lg font-bold text-[#1F2937]">{store.name}</h1>
          )}
          {store.isPaused && (
            <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-800">
              <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" /> Paused: customers cannot order right now
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
          {lastUpdated && <span>Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>}
          <button
            type="button"
            onClick={() => void reload()}
            disabled={refreshing}
            className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 font-semibold text-[#176B2C] cursor-pointer disabled:opacity-50"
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
              tab === key ? 'border-[#218838] bg-[#218838] text-white' : 'border-[#E5E7EB] bg-white text-[#374151]'
            }`}
          >
            {label}
            <span
              className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                key === 'NEW' && grouped.NEW.length && tab !== key ? 'bg-red-600 text-white' : tab === key ? 'bg-white/25' : 'bg-[#F1F5F9]'
              }`}
            >
              {grouped[key].length}
            </span>
          </button>
        ))}
      </div>

      {ordersLoading ? (
        <OrderListSkeleton count={3} />
      ) : error && !orders.length ? (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center text-sm text-[#6B7280]">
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
    <article className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-[#1F2937]">{order.orderNumber}</p>
          <p className="text-xs text-[#6B7280]">
            {formatOrderTime(order.createdAt)} · {order.vertical === 'QUICK' ? 'Quick' : order.vertical.charAt(0) + order.vertical.slice(1).toLowerCase()} ·{' '}
            {order.fulfilmentMode === 'PICKUP' ? 'Pickup' : 'Delivery'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-bold text-[#475569]">{order.statusLabel}</span>
      </div>

      <AcceptTimer order={order} />

      <div className="mt-3 space-y-1.5 text-sm">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="font-semibold text-[#1F2937]">{order.customerName}</span>
          <a href={`tel:+91${order.customerPhone}`} className="inline-flex items-center gap-1 font-semibold text-[#176B2C]">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" /> {order.customerPhone}
          </a>
        </p>
        {order.fulfilmentMode === 'DELIVERY' ? (
          <p className="flex gap-1.5 text-[#374151]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
            <span>
              {[address?.addressLine, address?.landmark, address?.city, address?.pincode].filter(Boolean).join(', ')}
              {typeof order.deliveryDistanceKm === 'number' && (
                <span className="ml-1 inline-flex items-center gap-0.5 text-xs text-[#6B7280]">
                  <Bike className="h-3 w-3" aria-hidden="true" /> {order.deliveryDistanceKm.toFixed(1)} km
                </span>
              )}
            </span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-[#374151]">
            <Store className="h-4 w-4 text-[#218838]" aria-hidden="true" /> Customer picks up from the shop
          </p>
        )}
        {order.deliveryNote && <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">Note: {order.deliveryNote}</p>}
      </div>

      <ul className="mt-3 divide-y divide-[#F1F5F9] border-y border-[#F1F5F9] text-sm">
        {order.items.map((item) => {
          const detail = [item.variantLabel, ...item.selectedOptions.map((o) => o.optionLabel)].filter(Boolean).join(', ');
          return (
            <li key={item.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-semibold">{item.requestedQuantity} ×</span> {item.productName}
                {detail && <span className="block text-xs text-[#6B7280]">{detail}</span>}
                {item.customerNote && <span className="block text-xs italic text-amber-800">“{item.customerNote}”</span>}
              </span>
              <span className="shrink-0 tabular-nums text-[#374151]">{formatINR(item.lineTotalPaise)}</span>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 flex justify-between text-sm">
        <span className="text-[#6B7280]">{paymentMethodLabel(order.paymentMethod)}</span>
        <span className="font-bold tabular-nums text-[#1F2937]">{formatINR(order.totalPaise)}</span>
      </p>

      {stopped && (
        <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {order.cancellation?.cancelledBy === 'CUSTOMER' ? 'Cancelled by the customer' : stopped.label}
          {stopped.reason ? ` · “${stopped.reason}”` : ''}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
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
              className="min-h-[44px] border-red-300 text-red-700"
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
        urgent ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'
      }`}
    >
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      {left > 0
        ? `Accept within ${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`
        : 'Acceptance time is over'}
    </p>
  );
};

const ReasonDialog: React.FC<{
  action: SellerAction;
  orderNumber: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}> = ({ action, orderNumber, busy, onCancel, onConfirm }) => {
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
            className="bg-red-600 hover:bg-red-700"
            isLoading={busy}
            disabled={!valid}
            onClick={() => onConfirm(reason)}
          >
            {action.label}
          </Button>
        </div>
      }
    >
      <label className="block text-sm font-medium text-[#374151]">
        Reason (the customer sees this)
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={250}
          rows={3}
          className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2"
          placeholder="e.g. Item out of stock"
        />
      </label>
    </Modal>
  );
};
