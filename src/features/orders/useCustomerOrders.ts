import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { apiGet, apiSend } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { isActiveOrder, type CustomerOrder } from '../../types/customerOrders';

/** How often an active order is refreshed while its tracking page is open. */
const TRACKING_REFRESH_MS = 20_000;
const NO_ORDERS: CustomerOrder[] = [];

const matches = (order: CustomerOrder, key: string) => order.id === key || order.orderNumber === key;

export interface CustomerOrdersResult {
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

/**
 * The signed-in customer's real orders from `GET /api/orders` (session cookie). Kept apart from
 * the demo OrderContext, which some old screens still use.
 *
 * `trackOrderKey`: refresh every 20 s while that order is still active (its tracking page is open).
 */
export function useCustomerOrders(options: { trackOrderKey?: string } = {}): CustomerOrdersResult {
  const { authUser, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const uid = authUser?.uid ?? null;
  const key = queryKeys.customerOrders(uid ?? '');
  const { trackOrderKey } = options;

  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      apiGet<{ orders?: CustomerOrder[] }>('/api/orders', 'Unable to load your orders.').then((d) => d.orders ?? []),
    enabled: !!uid,
    refetchInterval: (q) => {
      if (!trackOrderKey) return false;
      const order = q.state.data?.find((o) => matches(o, trackOrderKey));
      return order && isActiveOrder(order) ? TRACKING_REFRESH_MS : false;
    },
  });

  const { refetch } = query;
  const refresh = useCallback(async () => {
    if (uid) await refetch();
  }, [uid, refetch]);

  const cancel = useMutation({
    mutationFn: ({ orderNumber, reason }: { orderNumber: string; reason: string }) =>
      apiSend(
        `/api/orders/${encodeURIComponent(orderNumber)}/status`,
        'PATCH',
        { status: 'cancelled', reason: reason.trim().slice(0, 300) || 'Cancelled by customer' },
        'Unable to cancel this order.'
      ),
    // Returning the promise makes cancelOrder resolve after the list is fresh.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.customerOrders(uid ?? '') }),
  });
  const { mutateAsync } = cancel;
  const cancelOrder = useCallback(
    async (orderNumber: string, reason: string) => {
      await mutateAsync({ orderNumber, reason });
    },
    [mutateAsync]
  );

  const orders = uid ? (query.data ?? NO_ORDERS) : NO_ORDERS;
  const loading = authLoading || (!!uid && query.isPending);
  const error = uid && query.error ? query.error.message : '';

  return useMemo(
    () => ({
      orders,
      activeOrders: orders.filter(isActiveOrder),
      pastOrders: orders.filter((o) => !isActiveOrder(o)),
      loading,
      error,
      refresh,
      findOrder: (k: string) => orders.find((o) => matches(o, k)),
      cancelOrder,
    }),
    [orders, loading, error, refresh, cancelOrder]
  );
}
