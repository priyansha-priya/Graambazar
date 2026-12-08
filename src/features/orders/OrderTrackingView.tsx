import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, Phone, Store, X } from 'lucide-react';
import { Tz } from '../../components/ui/TzIcon';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomerOrders } from './useCustomerOrders';
import { Button } from '../../components/ui/Button';
import { BackLink } from '../../components/ui/BackLink';
import { Modal } from '../../components/ui/Modal';
import { OrderTrackingSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { isActiveOrder, type CustomerOrder } from '../../types/customerOrders';
import { PushPromptCard } from '../push/PushPromptCard';
import { CelebrationScreen } from '../../components/feedback/CelebrationScreen';
import { formatOrderTime, orderStatusTone, paymentMethodLabel } from './orderDisplay';
import { downloadReceipt, receiptReady } from './receiptDownload';

const DELIVERED_SEEN_KEY = 'tazgo_delivered_seen';

/**
 * True once, when an order the customer is watching turns delivered on this page (not when an
 * already delivered order is opened). Remembered per order on this device, so a reload or a later
 * visit does not celebrate again. When it ends, this order page stays open.
 */
function useDeliveredMoment(order: CustomerOrder | undefined): [boolean, () => void] {
  const firstStatus = useRef<string | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!order) return;
    if (firstStatus.current === null) firstStatus.current = order.status;
    if (order.status !== 'completed' || firstStatus.current === 'completed') return;
    let seen: string[] = [];
    try {
      seen = JSON.parse(localStorage.getItem(DELIVERED_SEEN_KEY) ?? '[]');
    } catch {
      seen = [];
    }
    if (seen.includes(order.orderNumber)) return;
    localStorage.setItem(DELIVERED_SEEN_KEY, JSON.stringify([...seen, order.orderNumber].slice(-50)));
    setShow(true);
  }, [order]);
  return [show, () => setShow(false)];
}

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
  // An active order refreshes every 20 s while this page is open.
  const { findOrder, loading, error, refresh } = useCustomerOrders({ trackOrderKey: orderKey });
  const order = findOrder(orderKey);
  const [celebrating, endCelebration] = useDeliveredMoment(order);

  const back = <BackLink onClick={onBackToOrders}>My orders</BackLink>;

  if (!authUser && !authLoading) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-xl font-bold text-ink">Sign in to track your order</h1>
        <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
          Sign in
        </Button>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl text-left">
        {back}
        <div className="mt-4">
          {loading || authLoading ? (
            <OrderTrackingSkeleton />
          ) : (
            <div className="rounded-2xl border border-line bg-card p-6 text-center">
              <p className="font-semibold text-ink">{error || 'We could not find this order.'}</p>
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
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl text-left">
      {celebrating && (
        <CelebrationScreen
          title="Order delivered!"
          detail={
            <>
              Your order from <span className="font-semibold text-ink">{order.sellerName}</span> is here. Enjoy!
            </>
          }
          countdownLabel="Showing your order…"
          actionLabel="View order"
          onDone={endCelebration}
        />
      )}
      {back}
      <OrderHeader order={order} />
      {isActiveOrder(order) && (
        <PushPromptCard className="mt-4" title="Get updates on this order" body="We'll tell you when it's accepted, on its way and delivered, even when Tazgo is closed." />
      )}
      <ProgressSteps order={order} />
      <OrderItems order={order} />
      <OrderDetails order={order} />
      {receiptReady(order.status) && <ReceiptDownload order={order} hasEmail={Boolean(authUser?.email)} />}
      {order.canCancel && <CancelOrder order={order} />}
    </div>
  );
};

const OrderHeader: React.FC<{ order: CustomerOrder }> = ({ order }) => (
  <section className="mt-2 overflow-hidden rounded-2xl border border-line bg-card shadow-xs">
    {/* The server's own wording for where the order is now, as the first thing read. */}
    <p
      className={`px-4 py-3 text-base font-bold transition-colors duration-[var(--tz-dur-base)] sm:px-5 ${orderStatusTone(order)}`}
      aria-live="polite"
    >
      {order.statusLabel}
    </p>
    <div className="p-4 sm:p-5">
      <h1 className="break-words text-xl font-bold text-ink">{order.sellerName}</h1>
      <p className="mt-0.5 text-sm text-ink-muted">
        <span className="break-all font-mono tabular-nums">{order.orderNumber}</span> · {formatOrderTime(order.createdAt)}
      </p>
      <AcceptCountdown order={order} />
      {order.sellerPhone && (
        <a
          href={`tel:${order.sellerPhone}`}
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-brand px-4 text-sm font-semibold text-brand-ink transition-colors duration-[var(--tz-dur-fast)] hover:bg-brand-soft"
        >
          <Phone className="h-4 w-4" aria-hidden="true" /> Call shop
        </a>
      )}
    </div>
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
    <p className="mt-3 flex items-center gap-2 rounded-xl bg-warning-soft p-3 text-sm text-warning-ink">
      <Tz.Pending className="h-4 w-4" />
      {left > 0 ? (
        <span className="min-w-0 flex-1">
          Waiting for the shop to accept ·{' '}
          <strong className="font-bold tabular-nums">
            {minutes}:{String(seconds).padStart(2, '0')}
          </strong>{' '}
          left
        </span>
      ) : (
        'The shop has not responded yet. We will update this page.'
      )}
    </p>
  );
};

const ProgressSteps: React.FC<{ order: CustomerOrder }> = ({ order }) => (
  <section className="mt-4 rounded-2xl border border-line bg-card p-4 shadow-xs sm:p-5" aria-label="Order progress">
    <ol className="relative">
      {order.progress.map((step, i) => {
        const last = i === order.progress.length - 1;
        const dot =
          step.state === 'done'
            ? 'bg-brand text-on-brand'
            : step.state === 'current'
              ? 'bg-card text-brand-ink ring-4 ring-brand/20 border-2 border-brand'
              : step.state === 'stopped'
                ? 'bg-error-fill text-white'
                : 'bg-card border-2 border-line text-transparent';
        return (
          <li key={`${step.status}-${i}`} className="relative flex gap-3 pb-5 last:pb-0" aria-current={step.state === 'current' ? 'step' : undefined}>
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-7 h-[calc(100%-24px)] w-0.5 transition-colors duration-[var(--tz-dur-sheet)] ${step.state === 'done' ? 'bg-brand' : 'bg-line'}`}
              />
            )}
            <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-[var(--tz-dur-sheet)] ${dot}`}>
              {step.state === 'done' && <Check className="h-4 w-4" aria-hidden="true" />}
              {step.state === 'current' && <span className="h-2.5 w-2.5 rounded-full bg-brand motion-safe:animate-pulse" />}
              {step.state === 'stopped' && <X className="h-4 w-4" aria-hidden="true" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={`font-semibold ${
                  step.state === 'current'
                    ? 'text-base font-bold text-brand-ink'
                    : step.state === 'upcoming'
                      ? 'text-sm text-ink-subtle'
                      : step.state === 'stopped'
                        ? 'text-sm text-error-ink'
                        : 'text-sm text-ink'
                }`}
              >
                {step.label}
                <span className="sr-only"> ({step.state})</span>
              </p>
              {step.at && <p className="text-xs text-ink-muted">{formatOrderTime(step.at)}</p>}
              {step.reason && <p className="mt-0.5 text-xs text-ink-muted">“{step.reason}”</p>}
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
    <section className="mt-4 rounded-2xl border border-line bg-card p-4 shadow-xs sm:p-5" aria-label="Items and bill">
      <h2 className="font-bold text-ink">Items</h2>
      <ul className="mt-2 divide-y divide-line text-sm">
        {order.items.map((item) => {
          const detail = [item.variantLabel, ...item.selectedOptions.map((o) => o.optionLabel)].filter(Boolean).join(', ');
          return (
            <li key={item.id} className="flex justify-between gap-3 py-2.5">
              <span className="min-w-0 break-words">
                {item.productName} <span className="text-ink-muted tabular-nums">× {item.requestedQuantity}</span>
                {detail && <span className="block text-xs text-ink-muted">{detail}</span>}
                {item.customerNote && <span className="block text-xs italic text-ink-muted">“{item.customerNote}”</span>}
              </span>
              <span className="shrink-0 tabular-nums">{formatINR(item.lineTotalPaise)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Items</dt>
          <dd className="tabular-nums">{formatINR(order.itemSubtotalPaise)}</dd>
        </div>
        {fees.map(([label, amount]) =>
          amount === null ? null : (
            <div key={label} className="flex justify-between">
              <dt className="text-ink-muted">{label}</dt>
              <dd className={`tabular-nums ${amount === 0 ? 'font-semibold text-success-ink' : ''}`}>{amount === 0 ? 'Free' : formatINR(amount)}</dd>
            </div>
          )
        )}
        <div className="flex justify-between border-t border-dashed border-line pt-2.5 text-base font-bold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatINR(order.totalPaise)}</dd>
        </div>
      </dl>
    </section>
  );
};

type RefundStatus = NonNullable<CustomerOrder['refunds']>[number]['status'];
const REFUND_TEXT: Record<RefundStatus, string> = {
  IN_PROGRESS: 'in progress',
  DONE: 'done',
  NOT_DONE: 'not done, our team will contact you',
};
const REFUND_TONE: Record<RefundStatus, string> = {
  IN_PROGRESS: 'bg-warning-soft text-warning-ink',
  DONE: 'bg-success-soft text-success-ink',
  NOT_DONE: 'bg-error-soft text-error-ink',
};

const OrderDetails: React.FC<{ order: CustomerOrder }> = ({ order }) => {
  const address = order.deliveryAddress;
  return (
    <section className="mt-4 space-y-3 rounded-2xl border border-line bg-card p-4 text-sm shadow-xs sm:p-5">
      {order.fulfilmentMode === 'DELIVERY' ? (
        <div className="flex gap-2">
          <Tz.Location className="mt-0.5 h-4 w-4 text-brand-ink" />
          <div className="min-w-0 break-words">
            <p className="font-semibold text-ink">Delivering to</p>
            <p className="text-ink">
              {[address?.addressLine, address?.landmark, address?.city, address?.pincode].filter(Boolean).join(', ')}
            </p>
            {order.deliveryNote && <p className="text-xs text-ink-muted">Note: {order.deliveryNote}</p>}
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">Pickup from {order.sellerName}</p>
            {order.deliveryNote && <p className="text-xs text-ink-muted">Note: {order.deliveryNote}</p>}
          </div>
        </div>
      )}
      <p className="text-ink">
        <span className="font-semibold text-ink">Payment:</span> {paymentMethodLabel(order.paymentMethod)}
        {order.paymentStatus === 'CAPTURED' ? ' · Paid' : ''}
      </p>
      {order.cancellation && (
        <p className="rounded-xl bg-error-soft p-3 text-error-ink">
          Cancelled {formatOrderTime(order.cancellation.cancelledAt)}
          {order.cancellation.reason ? ` · “${order.cancellation.reason}”` : ''}
        </p>
      )}
      {order.refunds?.map((refund, i) => (
        <p
          key={`${refund.updatedAt}-${i}`}
          className={`rounded-xl p-3 ${REFUND_TONE[refund.status]}`}
        >
          <span className="font-semibold">Refund {formatINR(refund.amountPaise)}</span> · {REFUND_TEXT[refund.status]} ·{' '}
          {formatOrderTime(refund.updatedAt)}
        </p>
      ))}
    </section>
  );
};

/** Delivered orders: the receipt PDF. Also emailed once on delivery when the account has an email. */
const ReceiptDownload: React.FC<{ order: CustomerOrder; hasEmail: boolean }> = ({ order, hasEmail }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const download = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await downloadReceipt(order.orderNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download the receipt.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mt-4">
      <Button variant="outline" className="w-full" isLoading={busy} leftIcon={<Download className="h-4 w-4" />} onClick={() => void download()}>
        Download receipt
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-center text-sm text-error-ink">
          {error}
        </p>
      )}
      {!hasEmail && <p className="mt-2 text-center text-xs text-ink-muted">Add an email in Profile to get receipts by email.</p>}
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 flex min-h-11 w-full items-center justify-center rounded-full border-[1.5px] border-error-line text-sm font-semibold text-error-ink cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-error-soft"
      >
        Cancel order
      </button>
      <Modal
        isOpen={open}
        onClose={() => !busy && setOpen(false)}
        // The title is one truncated line; a long order number goes in the description instead.
        title="Cancel this order?"
        description={`Order ${order.orderNumber} from ${order.sellerName}`}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setOpen(false)}>
              Keep order
            </Button>
            <Button variant="destructive" size="sm" isLoading={busy} onClick={() => void confirm()}>
              Cancel order
            </Button>
          </div>
        }
      >
        <label className="block text-sm font-medium text-ink">
          Reason (optional)
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={300}
            rows={3}
            className="mt-1.5 w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink placeholder-ink-subtle focus:border-brand focus:outline-none"
            placeholder="e.g. Ordered by mistake"
          />
        </label>
        {error && (
          <p role="alert" className="mt-2 text-sm text-error-ink">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
};
