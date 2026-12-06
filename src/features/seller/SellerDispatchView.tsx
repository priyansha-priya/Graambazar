import React, { useState } from 'react';
import { InHouseRunner, useSeller } from '../../contexts/SellerContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { formatINR } from '../../utils/currency';
import { paymentMethodLabel } from '../orders/orderDisplay';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ReasonDialog } from './SellerOrdersTerminal';
import type { SellerAction, SellerOrder } from '../../types/sellerOrders';
import {
  AlertCircle,
  Loader2,
  MapPin,
  Phone,
  Power,
  RefreshCw,
  Store as StoreIcon,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';

/** Delivery orders the shop has packed; `out_for_delivery` ones are on the road. */
const READY_TO_SEND = ['ready_for_delivery'];
const ON_THE_ROAD = ['out_for_delivery'];

function fullAddress(order: SellerOrder): string {
  const a = order.deliveryAddress;
  if (!a) return '';
  const place = [a.locality, a.city].filter(Boolean).join(', ');
  return [a.addressLine, a.landmark ? `near ${a.landmark}` : '', place, a.pincode].filter(Boolean).join(', ');
}

export const SellerDispatchView: React.FC = () => {
  const { currentSeller, runners: loadedRunners, addRunner, toggleRunnerAvailability, deleteRunner, refreshSellerRunners } =
    useSeller();
  const { store, storesLoading, orders, ordersLoading, error, refresh } = useSellerOrders();
  // Runners follow SellerContext's store, which catches up a moment after a store switch: until
  // then they belong to the previous store, so none are offered.
  const runners = store && currentSeller?.id === store.id ? loadedRunners : [];

  const [showAddRunner, setShowAddRunner] = useState(false);
  const [runnerName, setRunnerName] = useState('');
  const [runnerPhone, setRunnerPhone] = useState('');
  const [runnerRole, setRunnerRole] = useState<InHouseRunner['role']>('Shop Runner');
  const [runnerFeedback, setRunnerFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const deliveries = orders.filter((o) => o.fulfilmentMode === 'DELIVERY');
  const readyToSend = deliveries.filter((o) => READY_TO_SEND.includes(o.status));
  const onTheRoad = deliveries.filter((o) => ON_THE_ROAD.includes(o.status));

  const handleAddRunner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runnerName.trim() || !runnerPhone.trim() || isAdding) return;
    setIsAdding(true);
    setRunnerFeedback(null);
    const res = await addRunner({ name: runnerName.trim(), phone: runnerPhone.trim(), role: runnerRole });
    setIsAdding(false);
    setRunnerFeedback({ ok: res.success, text: res.message });
    if (res.success) {
      setRunnerName('');
      setRunnerPhone('');
      setShowAddRunner(false);
      window.setTimeout(() => setRunnerFeedback(null), 3000);
    }
  };

  if (storesLoading && !store) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-ink-muted" role="status">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading your store…
      </div>
    );
  }

  if (!store) {
    return (
      <div className="bg-card rounded-2xl border border-line p-8 text-center space-y-2">
        <StoreIcon className="w-8 h-8 mx-auto text-ink-subtle" />
        <p className="text-sm font-bold text-ink">No store yet</p>
        <p className="text-xs text-ink-muted">Delivery dispatch appears here once you have a Tazgo store.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Delivery Dispatch</h2>
          <p className="text-xs text-ink-muted">Your delivery staff and the orders they take to customers.</p>
        </div>

        <Button
          variant={showAddRunner ? 'secondary' : 'primary'}
          size="sm"
          leftIcon={showAddRunner ? <X className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
          onClick={() => setShowAddRunner((prev) => !prev)}
        >
          {showAddRunner ? 'Cancel' : 'Add Runner'}
        </Button>
      </div>

      {runnerFeedback && (
        <div
          role={runnerFeedback.ok ? 'status' : 'alert'}
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${
            runnerFeedback.ok
              ? 'bg-success-soft border-success-line text-success-ink'
              : 'bg-error-soft border-error-line text-error-ink'
          }`}
        >
          {runnerFeedback.text}
        </div>
      )}

      {showAddRunner && (
        <form
          onSubmit={handleAddRunner}
          className="bg-card rounded-2xl border border-line p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label htmlFor="runner-name" className="block text-[11px] font-semibold text-ink mb-1">
              Runner Name
            </label>
            <input
              id="runner-name"
              type="text"
              value={runnerName}
              onChange={(e) => setRunnerName(e.target.value)}
              placeholder="e.g. Raju Verma"
              className="w-full px-3 py-2 text-xs rounded-xl border border-line-strong outline-none focus:border-brand"
              required
            />
          </div>
          <div>
            <label htmlFor="runner-phone" className="block text-[11px] font-semibold text-ink mb-1">
              Mobile Number
            </label>
            <input
              id="runner-phone"
              type="tel"
              inputMode="tel"
              value={runnerPhone}
              onChange={(e) => setRunnerPhone(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full px-3 py-2 text-xs rounded-xl border border-line-strong outline-none focus:border-brand"
              required
            />
          </div>
          <div>
            <label htmlFor="runner-role" className="block text-[11px] font-semibold text-ink mb-1">
              Staff Role
            </label>
            <select
              id="runner-role"
              value={runnerRole}
              onChange={(e) => setRunnerRole(e.target.value as InHouseRunner['role'])}
              className="w-full px-3 py-2 text-xs rounded-xl border border-line-strong outline-none focus:border-brand bg-card"
            >
              <option value="Shop Runner">Shop Runner</option>
              <option value="Delivery Staff">Delivery Staff</option>
              <option value="Family Helper">Family Helper</option>
            </select>
          </div>
          <Button variant="primary" size="sm" type="submit" disabled={isAdding}>
            {isAdding ? 'Saving…' : 'Save Runner'}
          </Button>
        </form>
      )}

      {/* Staff runner cards */}
      {runners.length === 0 ? (
        <div className="bg-card rounded-2xl border border-dashed border-line-strong p-6 text-center space-y-1">
          <Truck className="w-7 h-7 mx-auto text-ink-subtle" />
          <p className="text-sm font-bold text-ink">No runners yet</p>
          <p className="text-xs text-ink-muted">Add the people who deliver your orders, then pick one for each delivery.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {runners.map((runner) => (
            <div key={runner.id} className="bg-card rounded-2xl border border-line p-4 shadow-xs flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center font-bold ${
                      runner.isAvailable ? 'bg-success-soft text-success' : 'bg-surface-muted text-ink-subtle'
                    }`}
                  >
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ink truncate">{runner.name}</p>
                    <p className="text-[11px] text-ink-muted">{runner.role}</p>
                    <a href={`tel:+91${runner.phone}`} className="text-[11px] font-semibold text-brand-ink">
                      +91 {runner.phone}
                    </a>
                  </div>
                </div>

                <Badge variant={runner.activeOrdersCount > 0 ? 'warning' : 'success'} size="sm">
                  {runner.activeOrdersCount} active
                </Badge>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => toggleRunnerAvailability(runner.id)}
                  aria-pressed={runner.isAvailable}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    runner.isAvailable
                      ? 'bg-success-soft text-success hover:bg-success-line/40'
                      : 'bg-surface-muted text-ink-muted hover:bg-line'
                  }`}
                >
                  <Power className="w-3 h-3" />
                  <span>{runner.isAvailable ? 'On Duty' : 'Off Duty'}</span>
                </button>

                {runner.activeOrdersCount === 0 && (
                  <button
                    type="button"
                    onClick={() => deleteRunner(runner.id)}
                    className="p-2 text-ink-subtle hover:text-error rounded-lg transition-colors cursor-pointer"
                    title="Remove runner"
                    aria-label={`Remove ${runner.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-error-soft border border-error-line text-error-ink text-xs font-semibold" role="alert">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </span>
          <Button variant="secondary" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => void refresh()}>
            Try again
          </Button>
        </div>
      )}

      <DispatchSection
        title="Ready to send"
        empty="No packed delivery orders waiting for a runner."
        orders={readyToSend}
        loading={ordersLoading}
        runners={runners}
        onAssigned={() => void refreshSellerRunners()}
      />
      <DispatchSection
        title="Out for delivery"
        empty="No orders on the road right now."
        orders={onTheRoad}
        loading={ordersLoading}
        runners={runners}
        onAssigned={() => void refreshSellerRunners()}
      />
    </div>
  );
};

const DispatchSection: React.FC<{
  title: string;
  empty: string;
  orders: SellerOrder[];
  loading: boolean;
  runners: InHouseRunner[];
  onAssigned: () => void;
}> = ({ title, empty, orders, loading, runners, onAssigned }) => (
  <section className="bg-card rounded-2xl border border-line p-4 sm:p-5 shadow-xs">
    <h3 className="font-bold text-sm uppercase tracking-wider text-ink mb-4">
      {title} ({orders.length})
    </h3>
    {loading && orders.length === 0 ? (
      <p className="flex items-center justify-center gap-2 text-xs text-ink-muted py-8" role="status">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading orders…
      </p>
    ) : orders.length === 0 ? (
      <p className="text-xs text-ink-muted py-8 text-center">{empty}</p>
    ) : (
      <div className="space-y-3">
        {orders.map((order) => (
          <DispatchCard key={order.id} order={order} runners={runners} onAssigned={onAssigned} />
        ))}
      </div>
    )}
  </section>
);

const DispatchCard: React.FC<{ order: SellerOrder; runners: InHouseRunner[]; onAssigned: () => void }> = ({
  order,
  runners,
  onAssigned,
}) => {
  const { store, act, refresh } = useSellerOrders();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState<SellerAction | null>(null);
  const address = fullAddress(order);
  // On-duty runners, plus the one already on this order (even if now off duty).
  const choices = runners.filter((r) => r.isAvailable || r.id === order.assignedRunnerId);

  const run = async (action: SellerAction, reason?: string) => {
    if (busy) return;
    setBusy(action.status);
    setError('');
    try {
      await act(order.orderNumber, action.status, reason);
      setAsking(null);
      onAssigned();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update this order.');
    } finally {
      setBusy(null);
    }
  };

  const assign = async (runnerId: string) => {
    if (!store || !runnerId || busy) return;
    setBusy('runner');
    setError('');
    try {
      const res = await fetch(
        `/api/seller/${encodeURIComponent(store.id)}/orders/${encodeURIComponent(order.orderNumber)}/assign-runner`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ runnerId }) }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setError(data.error || 'Unable to assign this runner.');
      await refresh();
      onAssigned();
    } catch {
      setError('Unable to assign this runner. Check your connection.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="p-4 bg-page border border-line rounded-xl flex flex-col lg:flex-row lg:items-start justify-between gap-4 text-xs">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-bold text-ink">{order.orderNumber}</span>
          <Badge variant="info" size="sm">{order.statusLabel}</Badge>
          <span className="font-bold text-brand-ink">
            {formatINR(order.totalPaise)} · {paymentMethodLabel(order.paymentMethod)}
          </span>
        </div>

        <p className="text-ink-muted">
          Customer: <strong className="text-ink">{order.customerName}</strong>
        </p>

        {address && (
          <p className="flex items-start gap-1.5 text-ink">
            <MapPin className="w-3.5 h-3.5 mt-0.5 text-brand-ink shrink-0" />
            <span>{address}</span>
          </p>
        )}
        {order.deliveryNote && <p className="text-ink-muted">Note: {order.deliveryNote}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label htmlFor={`runner-${order.id}`} className="font-semibold text-ink">
            Runner
          </label>
          <select
            id={`runner-${order.id}`}
            value={order.assignedRunnerId ?? ''}
            disabled={Boolean(busy) || choices.length === 0}
            onChange={(e) => void assign(e.target.value)}
            className="min-w-[10rem] px-2.5 py-2 text-xs rounded-lg border border-line-strong bg-card text-ink outline-none focus:border-brand disabled:opacity-60"
          >
            <option value="" disabled>
              {runners.length === 0 ? 'Add a runner first' : choices.length === 0 ? 'No runner on duty' : 'Choose a runner'}
            </option>
            {choices.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.isAvailable ? '' : ' (off duty)'}
              </option>
            ))}
          </select>
          {busy === 'runner' && <Loader2 className="w-3.5 h-3.5 animate-spin text-ink-muted" aria-label="Assigning" />}
          {order.assignedRunnerName && !order.assignedRunnerId && (
            <span className="text-ink-muted">{order.assignedRunnerName}</span>
          )}
        </div>

        {error && (
          <p className="text-error-ink font-semibold" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href={`tel:+91${order.customerPhone}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-card border border-line text-ink hover:bg-surface-muted font-semibold text-xs"
        >
          <Phone className="w-3.5 h-3.5 text-brand-ink" />
          <span>Call customer</span>
        </a>
        {order.nextActions.map((action) => (
          <Button
            key={action.status}
            variant={action.tone === 'danger' ? 'secondary' : 'primary'}
            size="sm"
            className={action.tone === 'danger' ? 'text-error-ink' : ''}
            isLoading={busy === action.status}
            disabled={Boolean(busy)}
            onClick={() => (action.needsReason ? setAsking(action) : void run(action))}
          >
            {action.label}
          </Button>
        ))}
      </div>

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
