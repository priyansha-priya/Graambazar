import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock, MapPin, Phone, Store, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomerOrders } from '../../contexts/CustomerOrdersContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { OrderTrackingSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { isActiveOrder, type CustomerOrder } from '../../types/customerOrders';
import { formatOrderTime, orderStatusTone, paymentMethodLabel } from './orderDisplay';

/** How often an active order is refreshed while its page is open. */
const REFRESH_MS = 20_000;

export interface OrderTrackingViewProps {
  /** Order id or order number. */
  orderKey: string;
  onBackToOrders: () => void;
  onBackToHome: () => void;
  onRequireAuth: () => void;
}

/** One order's live status, items and bill, all from GET /api/orders. */
export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({ orderKey, onBackToOrders, onBackToHome, onRequireAuth }) => {
  const { authUser, authLoading } = useAuth();
  const { findOrder, loading, error, refresh } = useCustomerOrders();
  const order = findOrder(orderKey);
  const active = order ? isActiveOrder(order) : false;

  // Keep an active order fresh while its page is open.
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [active, refresh]);

  const back = (
    <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBackToOrders}>
      My orders
    </Button>
  );

  if (!authUser && !authLoading) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <h1 className="text-xl font-bold text-[#1F2937]">Sign in to track your order</h1>
        <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
          Sign in
        </Button>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-5 text-left">
        {back}
        <div className="mt-4">
          {loading || authLoading ? (
            <OrderTrackingSkeleton />
          ) : (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
              <p className="font-semibold text-[#1F2937]">{error || 'We could not find this order.'}</p>
              <div className="mt-3 flex justify-center gap-2">
                <Button variant="outline" onClick={() => void refresh()}>
                  Retry
                </Button>
                <Button variant="secondary" onClick={onBackToHome}>
                  Back to shopping
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-5 pb-28 text-left">
      {back}
      <OrderHeader order={order} />
      <ProgressSteps order={order} />
      <OrderItems order={order} />
      <OrderDetails order={order} />
      {order.canCancel && <CancelOrder order={order} />}
    </main>
  );
};

const OrderHeader: React.FC<{ order: CustomerOrder }> = ({ order }) => (
  <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-[#1F2937]">{order.sellerName}</h1>
        <p className="text-sm text-[#6B7280]">
          {order.orderNumber} · {formatOrderTime(order.createdAt)}
        </p>
      </div>
      <span className={`rounded-full px-3 py-1 text-xs font-bold ${orderStatusTone(order)}`} aria-live="polite">
        {order.statusLabel}
      </span>
    </div>
    <AcceptCountdown order={order} />
    {order.sellerPhone && (
      <a
        href={`tel:${order.sellerPhone}`}
        className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-sm font-semibold text-[#176B2C] hover:bg-[#E8F5E9]"
      >
        <Phone className="h-4 w-4" aria-hidden="true" /> Call shop
      </a>
    )}
  </section>
);

/** Food orders waiting for the shop: time left to accept. */
const AcceptCountdown: React.FC<{ order: CustomerOrder }> = ({ order }) => {
  const waiting = (order.status === 'placed' || order.status === 'pending') && Boolean(order.acceptDeadlineAt);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);
  if (!waiting || !order.acceptDeadlineAt) return null;
  const left = Math.max(0, new Date(order.acceptDeadlineAt).getTime() - now);
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return (
    <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-900">
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      {left > 0
        ? `Waiting for the shop to accept · ${minutes}:${String(seconds).padStart(2, '0')} left`
        : 'The shop has not responded yet. We will update this page.'}
    </p>
  );
};

const ProgressSteps: React.FC<{ order: CustomerOrder }> = ({ order }) => (
  <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Order progress">
    <ol className="relative">
      {order.progress.map((step, i) => {
        const last = i === order.progress.length - 1;
        const dot =
          step.state === 'done'
            ? 'bg-[#218838] text-white'
            : step.state === 'current'
              ? 'bg-white text-[#218838] ring-4 ring-[#218838]/20 border-2 border-[#218838]'
              : step.state === 'stopped'
                ? 'bg-red-600 text-white'
                : 'bg-white border-2 border-[#E5E7EB] text-transparent';
        return (
          <li key={`${step.status}-${i}`} className="relative flex gap-3 pb-5 last:pb-0" aria-current={step.state === 'current' ? 'step' : undefined}>
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-7 h-[calc(100%-24px)] w-0.5 ${step.state === 'done' ? 'bg-[#218838]' : 'bg-[#E5E7EB]'}`}
              />
            )}
            <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${dot}`}>
              {step.state === 'done' && <Check className="h-4 w-4" aria-hidden="true" />}
              {step.state === 'current' && <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#218838]" />}
              {step.state === 'stopped' && <X className="h-4 w-4" aria-hidden="true" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={`text-sm font-semibold ${step.state === 'upcoming' ? 'text-[#9CA3AF]' : step.state === 'stopped' ? 'text-red-700' : 'text-[#1F2937]'}`}>
                {step.label}
                <span className="sr-only"> ({step.state})</span>
              </p>
              {step.at && <p className="text-xs text-[#6B7280]">{formatOrderTime(step.at)}</p>}
              {step.reason && <p className="mt-0.5 text-xs text-[#6B7280]">“{step.reason}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  </section>
);

const OrderItems: React.FC<{ order: CustomerOrder }> = ({ order }) => {
  const fees = [
    ['Delivery', order.fulfilmentMode === 'DELIVERY' ? order.deliveryFeePaise : null],
    ['Packaging', order.packagingFeePaise || null],
    ['Handling', order.handlingFeePaise || null],
    ['Small cart fee', order.smallCartFeePaise || null],
    ['Platform fee', order.platformFeePaise || null],
    ['Taxes', order.taxPaise || null],
  ] as const;
  return (
    <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Items and bill">
      <h2 className="font-bold text-[#1F2937]">Items</h2>
      <ul className="mt-2 divide-y divide-[#F1F5F9] text-sm">
        {order.items.map((item) => {
          const detail = [item.variantLabel, ...item.selectedOptions.map((o) => o.optionLabel)].filter(Boolean).join(', ');
          return (
            <li key={item.id} className="flex justify-between gap-3 py-2.5">
              <span className="min-w-0">
                {item.productName} × {item.requestedQuantity}
                {detail && <span className="block text-xs text-[#6B7280]">{detail}</span>}
                {item.customerNote && <span className="block text-xs italic text-[#6B7280]">“{item.customerNote}”</span>}
              </span>
              <span className="shrink-0 tabular-nums">{formatINR(item.lineTotalPaise)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-2 space-y-1.5 border-t border-[#E5E7EB] pt-3 text-sm">
        <div className="flex justify-between">
          <dt>Items</dt>
          <dd className="tabular-nums">{formatINR(order.itemSubtotalPaise)}</dd>
        </div>
        {fees.map(([label, amount]) =>
          amount === null ? null : (
            <div key={label} className="flex justify-between">
              <dt>{label}</dt>
              <dd className="tabular-nums">{amount === 0 ? 'Free' : formatINR(amount)}</dd>
            </div>
          )
        )}
        <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatINR(order.totalPaise)}</dd>
        </div>
      </dl>
    </section>
  );
};

const OrderDetails: React.FC<{ order: CustomerOrder }> = ({ order }) => {
  const address = order.deliveryAddress;
  return (
    <section className="mt-4 space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-sm sm:p-5">
      {order.fulfilmentMode === 'DELIVERY' ? (
        <div className="flex gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1F2937]">Delivering to</p>
            <p className="text-[#374151]">
              {[address?.addressLine, address?.landmark, address?.city, address?.pincode].filter(Boolean).join(', ')}
            </p>
            {order.deliveryNote && <p className="text-xs text-[#6B7280]">Note: {order.deliveryNote}</p>}
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#218838]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1F2937]">Pickup from {order.sellerName}</p>
            {order.deliveryNote && <p className="text-xs text-[#6B7280]">Note: {order.deliveryNote}</p>}
          </div>
        </div>
      )}
      <p className="text-[#374151]">
        <span className="font-semibold text-[#1F2937]">Payment:</span> {paymentMethodLabel(order.paymentMethod)}
        {order.paymentStatus === 'CAPTURED' ? ' · Paid' : ''}
      </p>
      {order.cancellation && (
        <p className="rounded-lg bg-red-50 p-2.5 text-red-800">
          Cancelled {formatOrderTime(order.cancellation.cancelledAt)}
          {order.cancellation.reason ? ` · “${order.cancellation.reason}”` : ''}
        </p>
      )}
    </section>
  );
};

const CancelOrder: React.FC<{ order: CustomerOrder }> = ({ order }) => {
  const { cancelOrder } = useCustomerOrders();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await cancelOrder(order.orderNumber, reason);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel this order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" fullWidth className="mt-4 border-red-300 text-red-700" onClick={() => setOpen(true)}>
        Cancel order
      </Button>
      <Modal
        isOpen={open}
        onClose={() => !busy && setOpen(false)}
        title={`Cancel ${order.orderNumber}?`}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setOpen(false)}>
              Keep order
            </Button>
            <Button variant="primary" size="sm" isLoading={busy} className="bg-red-600 hover:bg-red-700" onClick={() => void confirm()}>
              Cancel order
            </Button>
          </div>
        }
      >
        <label className="block text-sm font-medium text-[#374151]">
          Reason (optional)
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={300}
            rows={3}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2"
            placeholder="e.g. Ordered by mistake"
          />
        </label>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
};
