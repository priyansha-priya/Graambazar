import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, LogIn, Package, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomerOrders } from '../../contexts/CustomerOrdersContext';
import { Button } from '../../components/ui/Button';
import { OrderListSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
import { isActiveOrder, type CustomerOrder } from '../../types/customerOrders';
import { orderStatusTone, formatOrderTime } from './orderDisplay';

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
    <main className="mx-auto max-w-3xl px-4 py-5 pb-28 text-left">
      <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBackToHome}>
        Back to shopping
      </Button>
      <div className="mt-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#1F2937]">My orders</h1>
        {authUser && (
          <button
            type="button"
            onClick={() => void reload()}
            disabled={refreshing}
            aria-label="Refresh orders"
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[#176B2C] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
          </button>
        )}
      </div>

      {!authUser && !authLoading ? (
        <section className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
          <LogIn className="mx-auto h-8 w-8 text-[#218838]" aria-hidden="true" />
          <h2 className="mt-2 font-bold text-[#1F2937]">Sign in to see your orders</h2>
          <p className="mt-1 text-sm text-[#6B7280]">Your orders and their live status appear here.</p>
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        </section>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Order groups">
            {([
              ['ACTIVE', `Active (${activeOrders.length})`],
              ['PAST', `Past (${pastOrders.length})`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`min-h-[44px] rounded-xl border text-sm font-bold cursor-pointer ${
                  tab === key ? 'border-[#218838] bg-[#E8F5E9] text-[#176B2C]' : 'border-[#E5E7EB] bg-white text-[#374151]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {loading || authLoading ? (
              <OrderListSkeleton />
            ) : error && !shown.length ? (
              <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
                {error}
                <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => void reload()}>
                  Retry
                </button>
              </div>
            ) : shown.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
                <Package className="mx-auto h-8 w-8 text-[#9CA3AF]" aria-hidden="true" />
                <p className="mt-2 font-semibold text-[#1F2937]">{tab === 'ACTIVE' ? 'No active orders' : 'No past orders yet'}</p>
                <Button variant="outline" className="mt-3" onClick={onBackToHome}>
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
    </main>
  );
};

const OrderCard: React.FC<{ order: CustomerOrder; onOpen: () => void }> = ({ order, onOpen }) => {
  const itemCount = order.items.length;
  const preview = order.items
    .slice(0, 2)
    .map((i) => `${i.productName} × ${i.requestedQuantity}`)
    .join(', ');
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left shadow-xs cursor-pointer hover:border-[#218838]/50"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#1F2937]">{order.sellerName}</p>
            <p className="text-xs text-[#6B7280]">
              {order.orderNumber} · {formatOrderTime(order.createdAt)}
            </p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${orderStatusTone(order)}`}>{order.statusLabel}</span>
        </div>
        <p className="mt-2 line-clamp-1 text-sm text-[#374151]">
          {preview}
          {itemCount > 2 ? ` +${itemCount - 2} more` : ''}
        </p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="font-bold tabular-nums text-[#1F2937]">{formatINR(order.totalPaise)}</span>
          <span className="flex items-center gap-0.5 font-semibold text-[#176B2C]">
            {isActiveOrder(order) ? 'Track order' : 'View details'} <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </button>
  );
};
