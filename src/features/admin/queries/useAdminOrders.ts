import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type { AdminRole } from '../../../types/admin';
import type {
  AdminCancelOrderPayload,
  ProcessOrderRefundPayload,
  RecordOrderReturnPayload,
} from '../../../contexts/OrderContext';
import type { Order } from '../../../types/order';
import { apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminErrorMessage, adminOrdersQuery } from './adminOrdersQuery';

const NO_ORDERS: Order[] = [];
type OrderAction = 'cancel' | 'return' | 'refund' | 'assign-rider';

/**
 * Admin orders and the admin order actions (`POST /api/admin/orders/:orderNumber/cancel | return |
 * refund`). The server records each action's history and audit row. An action resolves true once
 * the order list is fresh; on failure it shows the server's message in the admin error banner and
 * resolves false (as the old AdminContext functions did).
 */
export function useAdminOrders() {
  const { dbProfile } = useAuth();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const enabled = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const query = useQuery(adminOrdersQuery(enabled));

  const { mutateAsync } = useMutation({
    mutationFn: ({ orderNumber, action, body }: { orderNumber: string; action: OrderAction; body: object }) =>
      apiSend(`/api/admin/orders/${encodeURIComponent(orderNumber)}/${action}`, 'POST', body, 'Changes save nahi ho paaye. Please try again.'),
    // A cancel, return or refund can add payment and refund rows too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.adminOrders }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminFinance }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary }),
        // Assigning a rider moves the rider's fleet status (ON_DELIVERY / AVAILABLE).
        queryClient.invalidateQueries({ queryKey: queryKeys.adminFleet }),
      ]),
  });

  const run = useCallback(
    async (orderNumber: string, action: OrderAction, body: object): Promise<boolean> => {
      try {
        await mutateAsync({ orderNumber, action, body });
        reportApiError(null);
        return true;
      } catch (error) {
        reportApiError(adminErrorMessage(error));
        return false;
      }
    },
    [mutateAsync, reportApiError]
  );

  const adminCancelOrder = useCallback(
    (orderNumber: string, p: AdminCancelOrderPayload) =>
      run(orderNumber, 'cancel', { cancelledBy: p.cancelledBy, reason: p.reason, refundEligible: p.refundEligible, notes: p.notes }),
    [run]
  );
  const recordOrderReturn = useCallback(
    (orderNumber: string, p: RecordOrderReturnPayload) =>
      run(orderNumber, 'return', { status: p.status, reason: p.reason, returnedItems: p.returnedItems, notes: p.notes }),
    [run]
  );
  const processOrderRefund = useCallback(
    (orderNumber: string, p: ProcessOrderRefundPayload) =>
      run(orderNumber, 'refund', {
        amountPaise: p.amountPaise,
        status: p.status,
        method: p.method,
        reason: p.reason,
        referenceId: p.referenceId,
        failureReason: p.failureReason,
      }),
    [run]
  );

  /** Gives a delivery order to a platform rider (`null` takes it back). */
  const assignRider = useCallback(
    (orderNumber: string, deliveryPartnerId: string | null) => run(orderNumber, 'assign-rider', { deliveryPartnerId }),
    [run]
  );

  return {
    adminOrders: enabled ? (query.data ?? NO_ORDERS) : NO_ORDERS,
    assignRider,
    adminCancelOrder,
    recordOrderReturn,
    processOrderRefund,
  };
}
