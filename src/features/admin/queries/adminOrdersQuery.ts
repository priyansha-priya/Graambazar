import { queryOptions } from '@tanstack/react-query';
import { ApiError, apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { Order, OrderEvent, OrderItemSnapshot, OrderStatus, PaymentMethod, PaymentStatus } from '../../../types/order';

/**
 * Every platform order from `GET /api/admin/orders`, with its latest return, latest refund and
 * refundedPaise. Shared by AdminContext (first-load skeleton, error banner) and useAdminOrders.
 * Only an active admin loads it (`enabled`), so nobody else gets 401 / 403 noise.
 */
export const adminOrdersQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminOrders,
    queryFn: () =>
      apiGet<{ orders?: Record<string, unknown>[] }>('/api/admin/orders', 'Unable to load orders.').then((d) =>
        (d.orders ?? []).map(mapDbAdminOrder)
      ),
    enabled,
  });

/** The admin portal's message for a failed admin request (same wording as AdminContext). */
export function adminErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Session expired ya sign-in zaroori hai. Please Admin Google account se sign in karein.';
    if (error.status === 403) return 'Is action ke liye Admin role permission chahiye.';
    return error.message;
  }
  return 'Server se connection nahi ho paaya. Please try again.';
}

export function mapDbAdminOrder(raw: Record<string, unknown>): Order {
  const id = String(raw.orderNumber || raw.id || '');
  const itemsRaw = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
  const historyRaw = Array.isArray(raw.statusHistory)
    ? (raw.statusHistory as Record<string, unknown>[])
    : [];

  const items: OrderItemSnapshot[] = itemsRaw.map((item, idx) => ({
    id: String(item.id || `${id}_item_${idx}`),
    productId: String(item.productId || item.sku || item.id || `prod_${idx}`),
    productName: String(item.productName || 'Item'),
    catalogueType: String(item.catalogueType || 'GROCERY'),
    sku: typeof item.sku === 'string' ? item.sku : undefined,
    unitPricePaise: Number(item.unitPricePaise) || 0,
    requestedQuantity: Number(item.requestedQuantity) || 1,
    requestedUnitLabel: String(item.requestedUnitLabel || 'unit'),
    lineTotalPaise: Number(item.lineTotalPaise) || 0,
    customerNote: typeof item.customerNote === 'string' ? item.customerNote : undefined,
  }));

  const statusHistory: OrderEvent[] = historyRaw.map((h, idx) => ({
    id: `${id}_evt_${idx}`,
    orderId: id,
    fromStatus: (String(h.fromStatus || 'placed') as OrderStatus),
    toStatus: (String(h.toStatus || raw.status || 'placed') as OrderStatus),
    actorRole: String(h.actorRole || 'SYSTEM'),
    reason: typeof h.reason === 'string' ? h.reason : undefined,
    timestamp: String(h.timestamp || raw.createdAt || new Date().toISOString()),
  }));

  return {
    id,
    orderNumber: id,
    customerId: String(raw.customerUid || 'customer'),
    customerName: String(raw.customerName || 'Customer'),
    customerPhone: String(raw.customerPhone || ''),
    sellerId: String(raw.sellerId || ''),
    sellerName: String(raw.sellerName || 'Tazgo Store'),
    sellerPhone: '',
    villageId: String(raw.villageId || ''),
    fulfilmentMode: raw.fulfilmentMode === 'PICKUP' ? 'PICKUP' : 'DELIVERY',
    deliveryAddress:
      raw.deliveryAddress && typeof raw.deliveryAddress === 'object'
        ? (raw.deliveryAddress as Order['deliveryAddress'])
        : undefined,
    deliveryNote: typeof raw.deliveryNote === 'string' ? raw.deliveryNote : undefined,
    status: String(raw.status || 'placed') as OrderStatus,
    statusHistory,
    items,
    paymentMethod: (String(raw.paymentMethod || 'COD') as PaymentMethod),
    paymentStatus: (String(raw.paymentStatus || 'pending') as PaymentStatus),
    itemSubtotalPaise: Number(raw.itemSubtotalPaise) || 0,
    deliveryFeePaise: Number(raw.deliveryFeePaise) || 0,
    packagingFeePaise: Number(raw.packagingFeePaise) || 0,
    platformFeePaise: Number(raw.platformFeePaise) || 0,
    totalPaise: Number(raw.totalPaise) || 0,
    cancellation:
      raw.cancellation && typeof raw.cancellation === 'object'
        ? (raw.cancellation as Order['cancellation'])
        : undefined,
    returnInfo:
      raw.returnInfo && typeof raw.returnInfo === 'object'
        ? (raw.returnInfo as Order['returnInfo'])
        : undefined,
    refundInfo:
      raw.refundInfo && typeof raw.refundInfo === 'object'
        ? (raw.refundInfo as Order['refundInfo'])
        : undefined,
    refundedPaise: Number(raw.refundedPaise) || 0,
    deliverer: raw.deliverer && typeof raw.deliverer === 'object' ? (raw.deliverer as Order['deliverer']) : null,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    updatedAt: String(raw.updatedAt || raw.createdAt || new Date().toISOString()),
  };
}
