import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { isActiveOrder, type CustomerOrder } from '../types/customerOrders';

/**
 * The signed-in customer's real orders from `GET /api/orders` (session cookie). Kept apart from
 * the demo OrderContext, which the seller and admin screens still use.
 */
interface CustomerOrdersContextType {
  orders: CustomerOrder[];
  activeOrders: CustomerOrder[];
  pastOrders: CustomerOrder[];
  /** True until the first load for the signed-in customer finishes. */
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  /** By id or order number. */
  findOrder: (key: string) => CustomerOrder | undefined;
  cancelOrder: (orderNumber: string, reason: string) => Promise<void>;
}

const CustomerOrdersContext = createContext<CustomerOrdersContextType | undefined>(undefined);

export const CustomerOrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser, authLoading } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = authUser?.uid ?? null;
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const id = ++requestId.current;
    try {
      const response = await fetch('/api/orders');
      const data = (await response.json().catch(() => ({}))) as { orders?: CustomerOrder[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Unable to load your orders.');
      // A later request (or a sign-out) wins over this one.
      if (id === requestId.current) {
        setOrders(data.orders ?? []);
        setError('');
      }
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Unable to load your orders.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading) return;
    requestId.current += 1;
    setOrders([]);
    setError('');
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void refresh();
  }, [userId, authLoading, refresh]);

  const cancelOrder = useCallback(
    async (orderNumber: string, reason: string) => {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled', reason: reason.trim().slice(0, 300) || 'Cancelled by customer' }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Unable to cancel this order.');
      await refresh();
    },
    [refresh]
  );

  const value = useMemo<CustomerOrdersContextType>(() => {
    const activeOrders = orders.filter(isActiveOrder);
    return {
      orders,
      activeOrders,
      pastOrders: orders.filter((o) => !isActiveOrder(o)),
      loading,
      error,
      refresh,
      findOrder: (key) => orders.find((o) => o.id === key || o.orderNumber === key),
      cancelOrder,
    };
  }, [orders, loading, error, refresh, cancelOrder]);

  return <CustomerOrdersContext.Provider value={value}>{children}</CustomerOrdersContext.Provider>;
};

export function useCustomerOrders(): CustomerOrdersContextType {
  const context = useContext(CustomerOrdersContext);
  if (!context) throw new Error('useCustomerOrders must be used within a CustomerOrdersProvider');
  return context;
}
