import React, { useMemo, useState } from 'react';
import { Bell } from 'lucide-react';
import { useSellerOrders } from '../../../contexts/SellerOrdersContext';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { formatINR } from '../../../utils/currency';
import { formatOrderTime, paymentMethodLabel } from '../../orders/orderDisplay';
import { sellerOrderGroup, type SellerAction, type SellerOrder } from '../../../types/sellerOrders';

/**
 * Header bell: the chosen store's real orders waiting to be accepted (from `SellerOrdersContext`,
 * refreshed every 15 s). The quick button is the server's first primary action that needs no
 * reason; anything else (reject with a reason, …) is done in the Live Queue.
 */
export const SellerOrderBell: React.FC<{ onOpenQueue: () => void }> = ({ onOpenQueue }) => {
  const { store, orders, act } = useSellerOrders();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ orderNumber: string; message: string } | null>(null);

  // Oldest first, like the Live Queue's New tab.
  const waiting = useMemo(
    () => orders.filter((o) => sellerOrderGroup(o.status) === 'NEW').reverse(),
    [orders]
  );
  const count = waiting.length;

  const quickAction = (order: SellerOrder): SellerAction | undefined =>
    order.nextActions.find((a) => a.tone === 'primary' && !a.needsReason);

  const run = async (order: SellerOrder, action: SellerAction) => {
    if (busy) return;
    setBusy(order.orderNumber);
    setError(null);
    try {
      await act(order.orderNumber, action.status);
    } catch (err) {
      setError({
        orderNumber: order.orderNumber,
        message: err instanceof Error ? err.message : 'Unable to update this order.',
      });
    } finally {
      setBusy(null);
    }
  };

  const openQueue = () => {
    setOpen(false);
    onOpenQueue();
  };

  return (
    <div className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
          count > 0 ? 'bg-warning-soft border-accent text-warning' : 'bg-card border-line text-ink-muted hover:bg-page'
        }`}
        title="New orders waiting to be accepted"
        aria-label={count > 0 ? `${count} new ${count === 1 ? 'order' : 'orders'} waiting` : 'New orders'}
        aria-expanded={open}
      >
        <Bell className={`w-4 h-4 ${count > 0 ? 'animate-bounce' : ''}`} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-error-fill text-white text-[10px] font-extrabold flex items-center justify-center">
            {count}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card rounded-2xl border border-line shadow-2xl z-50 overflow-hidden text-left">
            <div className="px-4 py-3 bg-page border-b border-line flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-ink">New orders</p>
                <p className="text-[11px] text-ink-muted truncate">
                  {store ? `${store.name} · ${count} waiting to be accepted` : 'No store on this account'}
                </p>
              </div>
              {store && (
                <button
                  type="button"
                  onClick={openQueue}
                  className="text-[11px] font-bold text-brand-ink hover:underline cursor-pointer shrink-0"
                >
                  Open Live Queue
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-line">
              {count === 0 ? (
                <div className="p-6 text-center text-xs text-ink-muted">No new orders right now.</div>
              ) : (
                waiting.slice(0, 8).map((order) => {
                  const action = quickAction(order);
                  const items = order.items.reduce((sum, i) => sum + i.requestedQuantity, 0);
                  return (
                    <div key={order.orderNumber} className="p-3.5 bg-warning-soft">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="w-2 h-2 rounded-full bg-error-fill shrink-0" />
                            <span className="font-mono text-[11px] font-bold text-ink">{order.orderNumber}</span>
                            <Badge variant="warning" size="sm">
                              {paymentMethodLabel(order.paymentMethod)}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-ink-muted mt-1">
                            {order.customerName} • {items} {items === 1 ? 'item' : 'items'} •{' '}
                            <strong className="text-brand-ink">{formatINR(order.totalPaise)}</strong>
                          </p>
                          <p className="text-[11px] text-ink-subtle mt-0.5">
                            {formatOrderTime(order.createdAt)} · {order.fulfilmentMode === 'PICKUP' ? 'Pickup' : 'Delivery'}
                          </p>
                        </div>
                        {action ? (
                          <Button
                            variant="primary"
                            size="sm"
                            isLoading={busy === order.orderNumber}
                            disabled={busy !== null}
                            onClick={() => void run(order, action)}
                          >
                            {action.label}
                          </Button>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={openQueue}>
                            Open
                          </Button>
                        )}
                      </div>
                      {error?.orderNumber === order.orderNumber && (
                        <p className="mt-1.5 text-[11px] text-error font-medium" role="alert">
                          {error.message}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            {count > 8 && (
              <button
                type="button"
                onClick={openQueue}
                className="w-full px-4 py-2.5 border-t border-line text-xs font-bold text-brand-ink hover:bg-page cursor-pointer"
              >
                See all {count} in the Live Queue
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
