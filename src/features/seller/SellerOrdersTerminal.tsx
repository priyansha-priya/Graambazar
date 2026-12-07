import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bike, Clock, LogIn, MapPin, Phone, RefreshCw, Store } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { queryKeys } from '../../lib/queryKeys';
import { Button } from '../../components/ui/Button';
import { StorePicker } from './StorePicker';
import { Modal } from '../../components/ui/Modal';
import { LiveOrdersSkeleton, OrderListSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { formatOrderTime, paymentMethodLabel } from '../orders/orderDisplay';
import { sellerOrderGroup, type SellerAction, type SellerOrder, type SellerOrderGroup } from '../../types/sellerOrders';
import { BecomePartnerButton } from '../partnerSignup/BecomePartnerButton';
import { PushPromptCard } from '../push/PushPromptCard';

const TABS: Array<{ key: SellerOrderGroup; label: string }> = [
  { key: 'NEW', label: 'New' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'READY', label: 'Ready & sent' },
  { key: 'DONE', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const SLOW_LOAD_MS = 8000;

/** True once `loading` has lasted SLOW_LOAD_MS; false again as soon as it stops. */
function useSlowLoad(loading: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!loading) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);
  return loading && slow;
}

/**
 * Over the skeleton when loading takes long: the screen stays, with a way to try again. The status
 * region is always there (empty until slow), so screen readers announce the text when it appears.
 */
const SlowLoadNote: React.FC<{ slow: boolean; onRetry?: () => void }> = ({ slow, onRetry }) => (
  <div role="status" className={slow ? 'mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning-ink' : 'sr-only'}>
    {slow && (
      <>
        <span className="min-w-0 flex-1">Still loading… the connection may be slow.</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="min-h-10 pointer-coarse:min-h-11 font-semibold underline cursor-pointer">
            Retry
          </button>
        )}
      </>
    )}
  </div>
);

/** Live orders queue for the shop's real orders. Buttons come from the server (`nextActions`). */
export const SellerOrdersTerminal: React.FC<{ onRequireAuth?: () => void }> = ({ onRequireAuth }) => {
  const { authUser, authLoading } = useAuth();
  const { storesLoading, reloadStores, store, orders, ordersLoading, ordersStoreId, error, lastUpdated, refresh } = useSellerOrders();
  const [tab, setTab] = useState<SellerOrderGroup>('NEW');
  const [refreshing, setRefreshing] = useState(false);
  const loadingStores = storesLoading || authLoading;
  const slow = useSlowLoad(loadingStores || ordersLoading);
  // Retry while a first load hangs: a plain refetch would just wait on the same stuck request,
  // so drop it first and ask again.
  const queryClient = useQueryClient();
  const retryStores = async () => {
    if (!authUser) return;
    await queryClient.cancelQueries({ queryKey: queryKeys.myStores(authUser.uid) });
    reloadStores();
  };
  const retryOrders = async () => {
    if (!store) return;
    await queryClient.cancelQueries({ queryKey: queryKeys.sellerOrders(store.id) });
    await refresh();
  };

  // Orders in the store's first list are old; one that arrives later while the screen is open
  // slides in once (its id stays in `arrived` for 2 s). Only a list loaded for the store on screen
  // counts, so a reload, a failed first load or a store switch never animates the whole list.
  const known = useRef<{ storeId: string; ids: Set<string> } | null>(null);
  const arrivalTimers = useRef<number[]>([]);
  const [arrived, setArrived] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (!store || ordersStoreId !== store.id) return;
    if (known.current?.storeId !== store.id) {
      known.current = { storeId: store.id, ids: new Set(orders.map((o) => o.id)) };
      setArrived(new Set());
      return;
    }
    const seen = known.current.ids;
    const fresh = orders.map((o) => o.id).filter((id) => !seen.has(id));
    if (fresh.length === 0) return;
    for (const id of fresh) seen.add(id);
    setArrived((prev) => new Set([...prev, ...fresh]));
    arrivalTimers.current.push(
      window.setTimeout(() => setArrived((prev) => new Set([...prev].filter((id) => !fresh.includes(id)))), 2000),
    );
  }, [store, ordersStoreId, orders]);
  useEffect(() => {
    const timers = arrivalTimers.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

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

  // Same shape as the code-download fallback (App.tsx), so the screen loads in one step.
  if (loadingStores) {
    return (
      <div>
        <SlowLoadNote slow={slow} onRetry={storesLoading && authUser ? () => void retryStores() : undefined} />
        <LiveOrdersSkeleton />
      </div>
    );
  }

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
            className="flex min-h-[40px] items-center gap-1 rounded-xl px-2 font-semibold text-brand-ink cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
          </button>
        </div>
      </header>

      {store?.isOwner && (
        <PushPromptCard title="Get new-order alerts" body="Hear about new orders even when Tazgo is closed or your phone is locked." />
      )}

      {/* Phones scroll the tabs sideways; the fade on the right says there are more. The end
          padding lets the last tab scroll clear of the fade. */}
      <div
        role="tablist"
        aria-label="Order groups"
        className="-mx-1 flex gap-2 overflow-x-auto scroll-pr-8 pl-1 pr-8 pb-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)]"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-10 pointer-coarse:min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
              tab === key ? 'border-brand bg-brand text-on-brand' : 'border-line bg-card text-ink hover:bg-surface-muted'
            }`}
          >
            {label}
            <span
              className={`min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums ${
                key === 'NEW' && grouped.NEW.length && tab !== key ? 'bg-error-fill text-on-inverse' : tab === key ? 'bg-on-brand/25' : 'bg-surface-muted'
              }`}
            >
              {grouped[key].length}
            </span>
          </button>
        ))}
      </div>

      {ordersLoading ? (
        <div>
          <SlowLoadNote slow={slow} onRetry={() => void retryOrders()} />
          <OrderListSkeleton count={3} label="Loading orders…" />
        </div>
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
        <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {shown.map((order) => (
            <li key={order.id} className={arrived.has(order.id) ? 'order-arrive' : undefined}>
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
        <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-bold text-ink-muted">{order.statusLabel}</span>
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
        {order.deliveryNote && <p className="rounded-xl bg-warning-soft px-2.5 py-1.5 text-xs text-warning-ink">Note: {order.deliveryNote}</p>}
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
        <p className="mt-2 rounded-xl bg-error-soft p-2 text-xs text-error-ink">
          {order.cancellation?.cancelledBy === 'CUSTOMER' ? 'Cancelled by the customer' : stopped.label}
          {stopped.reason ? ` · “${stopped.reason}”` : ''}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-error-ink">
          {error}
        </p>
      )}

      {/* The main step full width (it is what the partner taps most); reject / cancel below it. */}
      {(primary.length > 0 || danger.length > 0) && (
        <div className="mt-auto space-y-2 pt-3">
          {primary.map((action) => (
            <Button
              key={action.status}
              variant="primary"
              className="min-h-11 w-full"
              isLoading={busy === action.status}
              disabled={Boolean(busy)}
              onClick={() => void run(action)}
            >
              {action.label}
            </Button>
          ))}
          {danger.length > 0 && (
            <div className="flex gap-2">
              {danger.map((action) => (
                <Button
                  key={action.status}
                  variant="outline"
                  className="min-h-11 flex-1 border-error-line text-error-ink"
                  disabled={Boolean(busy)}
                  onClick={() => setAsking(action)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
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
      className={`mt-2 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold ${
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
      mobileSheet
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
          className="mt-1 w-full rounded-xl border border-line px-3 py-2"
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
