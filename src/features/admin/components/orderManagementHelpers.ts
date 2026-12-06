/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefundMethod,
  RefundStatus,
  ReturnStatus,
  OrderCancellationInfo,
} from '../../../types/order';
import { BADGE_TONES, BadgeVariant } from '../../../components/ui/Badge';

export type WorkflowStatusKey =
  | 'new'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'refunded';

export interface StatusStyleTokens {
  label: string;
  shortLabel: string;
  variant: BadgeVariant;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
  hoverClass: string;
}

export interface WorkflowStatusOption extends StatusStyleTokens {
  key: WorkflowStatusKey;
  description: string;
  requiresConfirmation?: boolean;
}

/**
 * One colour per status meaning (DESIGN.md "Status colour"): success = done, warning = waiting on
 * someone, info = moving along, error = failed or rejected, neutral = cancelled or closed.
 */
const statusTokens = (label: string, shortLabel: string, variant: BadgeVariant): StatusStyleTokens => ({
  label,
  shortLabel,
  variant,
  bgClass: BADGE_TONES[variant].bg,
  textClass: BADGE_TONES[variant].text,
  borderClass: '',
  dotClass: BADGE_TONES[variant].dotColor,
  hoverClass: 'hover:opacity-85',
});

export const WORKFLOW_STATUS_OPTIONS: ReadonlyArray<WorkflowStatusOption> = [
  { key: 'new', description: 'Placed, waiting for the partner to accept', ...statusTokens('New', 'New', 'warning') },
  { key: 'pending', description: 'Pending confirmation or payment verification', ...statusTokens('Pending', 'Pending', 'warning') },
  { key: 'confirmed', description: 'Accepted by the partner', ...statusTokens('Confirmed', 'Confirmed', 'info') },
  { key: 'preparing', description: 'Items being cooked or packed', ...statusTokens('Preparing', 'Preparing', 'info') },
  { key: 'ready', description: 'Ready for pickup or runner dispatch', ...statusTokens('Ready', 'Ready', 'info') },
  { key: 'out_for_delivery', description: 'On the way to the address', ...statusTokens('Out for Delivery', 'Out for Delivery', 'info') },
  { key: 'delivered', description: 'Handed over to the customer', ...statusTokens('Delivered', 'Delivered', 'success') },
  { key: 'cancelled', description: 'Order stopped with a cancellation reason', requiresConfirmation: true, ...statusTokens('Cancelled', 'Cancelled', 'neutral') },
  { key: 'returned', description: 'Items returned after delivery', requiresConfirmation: true, ...statusTokens('Returned', 'Returned', 'neutral') },
  { key: 'refunded', description: 'Customer refund processed', requiresConfirmation: true, ...statusTokens('Refunded', 'Refunded', 'success') },
];

export const ORDER_STATUS_META: Record<OrderStatus, StatusStyleTokens> = {
  placed: statusTokens('New', 'New', 'warning'),
  pending: statusTokens('Pending', 'Pending', 'warning'),
  accepted: statusTokens('Confirmed', 'Confirmed', 'info'),
  preparing: statusTokens('Preparing', 'Preparing', 'info'),
  ready_for_pickup: statusTokens('Ready (Pickup)', 'Ready', 'info'),
  ready_for_delivery: statusTokens('Ready (Delivery)', 'Ready', 'info'),
  out_for_delivery: statusTokens('Out for Delivery', 'Out for Delivery', 'info'),
  completed: statusTokens('Delivered', 'Delivered', 'success'),
  cancelled: statusTokens('Cancelled', 'Cancelled', 'neutral'),
  rejected: statusTokens('Rejected', 'Rejected', 'error'),
  delivery_failed: statusTokens('Delivery Failed', 'Delivery Failed', 'error'),
  returned: statusTokens('Returned', 'Returned', 'neutral'),
  refunded: statusTokens('Refunded', 'Refunded', 'success'),
};

export function mapOrderStatusToWorkflowKey(status: OrderStatus): WorkflowStatusKey {
  switch (status) {
    case 'placed':
      return 'new';
    case 'pending':
      return 'pending';
    case 'accepted':
      return 'confirmed';
    case 'preparing':
      return 'preparing';
    case 'ready_for_pickup':
    case 'ready_for_delivery':
      return 'ready';
    case 'out_for_delivery':
    case 'delivery_failed':
      return 'out_for_delivery';
    case 'completed':
      return 'delivered';
    case 'cancelled':
    case 'rejected':
      return 'cancelled';
    case 'returned':
      return 'returned';
    case 'refunded':
      return 'refunded';
  }
}

export function mapWorkflowKeyToOrderStatus(
  key: WorkflowStatusKey,
  fulfilmentMode: 'DELIVERY' | 'PICKUP' = 'DELIVERY'
): OrderStatus {
  switch (key) {
    case 'new':
      return 'placed';
    case 'pending':
      return 'pending';
    case 'confirmed':
      return 'accepted';
    case 'preparing':
      return 'preparing';
    case 'ready':
      return fulfilmentMode === 'PICKUP' ? 'ready_for_pickup' : 'ready_for_delivery';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    case 'returned':
      return 'returned';
    case 'refunded':
      return 'refunded';
  }
}

export function matchesWorkflowFilter(
  status: OrderStatus,
  filter: 'ALL' | WorkflowStatusKey
): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'ready') {
    return status === 'ready_for_pickup' || status === 'ready_for_delivery';
  }
  if (filter === 'cancelled') {
    return status === 'cancelled' || status === 'rejected';
  }
  return mapOrderStatusToWorkflowKey(status) === filter;
}

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: BadgeVariant }
> = {
  pending: { label: 'Pending', variant: 'warning' },
  collected: { label: 'Paid / Collected', variant: 'success' },
  settled: { label: 'Settled', variant: 'success' },
  reversed: { label: 'Reversed / Void', variant: 'neutral' },
  refunded: { label: 'Refunded', variant: 'success' },
  partially_refunded: { label: 'Partially Refunded', variant: 'info' },
  failed: { label: 'Payment Failed', variant: 'error' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: 'Cash on Delivery (COD)',
  SELLER_UPI: 'Partner UPI',
  UDHAR: 'Udhari credit',
};

export const RETURN_STATUS_META: Record<
  ReturnStatus,
  { label: string; variant: BadgeVariant }
> = {
  REQUESTED: { label: 'Return Requested', variant: 'warning' },
  APPROVED: { label: 'Return Approved', variant: 'info' },
  PICKED_UP: { label: 'Picked Up by Runner', variant: 'info' },
  RECEIVED: { label: 'Received at Store', variant: 'primary' },
  REJECTED: { label: 'Return Rejected', variant: 'error' },
};

export const REFUND_STATUS_META: Record<
  RefundStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'error' },
};

export const REFUND_METHOD_LABELS: Record<RefundMethod, string> = {
  ORIGINAL_UPI: 'Original UPI Account',
  BANK_TRANSFER: 'Direct Bank Transfer (IMPS/NEFT)',
  UDHAR_REVERSAL: 'Udhari Khata Reversal',
  CASH_SETTLEMENT: 'Cash Settlement',
  STORE_CREDIT: 'Marketplace Store Credit',
};

export interface OrderFinancialSummary {
  totalItemCount: number;
  totalQuantity: number;
  subtotalPaise: number;
  itemDiscountPaise: number;
  couponDiscountPaise: number;
  totalDiscountPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  taxPaise: number;
  taxLabel: string;
  platformFeePaise: number;
  totalPaidPaise: number;
  refundAmountPaise: number;
  completedRefundPaise: number;
  netRetainedPaise: number;
}

export function computeOrderFinancials(order: Order): OrderFinancialSummary {
  const totalItemCount = order.items.length;
  const totalQuantity = order.items.reduce((sum, it) => sum + (it.requestedQuantity || 0), 0);
  const derivedItemDiscount = order.items.reduce(
    (sum, it) => sum + (it.itemDiscountPaise || 0),
    0
  );
  const itemDiscountPaise =
    typeof order.itemDiscountPaise === 'number' ? order.itemDiscountPaise : derivedItemDiscount;
  const couponDiscountPaise = order.couponDiscountPaise || 0;
  const totalDiscountPaise = itemDiscountPaise + couponDiscountPaise;
  const deliveryFeePaise = order.deliveryFeePaise || 0;
  const packagingFeePaise = order.packagingFeePaise || 0;
  const taxPaise = order.taxPaise || 0;
  const taxLabel = order.taxLabel || 'Applicable Taxes (GST)';
  const platformFeePaise = order.platformFeePaise || 0;
  const subtotalPaise = order.itemSubtotalPaise;
  const totalPaidPaise = order.totalPaise;
  const refundAmountPaise = order.refundInfo?.amountPaise || 0;
  const completedRefundPaise =
    order.refundInfo?.status === 'COMPLETED' ? order.refundInfo.amountPaise : 0;
  const netRetainedPaise = Math.max(0, totalPaidPaise - completedRefundPaise);

  return {
    totalItemCount,
    totalQuantity,
    subtotalPaise,
    itemDiscountPaise,
    couponDiscountPaise,
    totalDiscountPaise,
    deliveryFeePaise,
    packagingFeePaise,
    taxPaise,
    taxLabel,
    platformFeePaise,
    totalPaidPaise,
    refundAmountPaise,
    completedRefundPaise,
    netRetainedPaise,
  };
}

export function getResolvedCancellationInfo(order: Order): OrderCancellationInfo | null {
  if (order.cancellation) return order.cancellation;
  if (order.status !== 'cancelled' && order.status !== 'rejected') return null;

  const cancelEv = order.statusHistory
    ?.slice()
    .reverse()
    .find((ev) => ev.toStatus === 'cancelled' || ev.toStatus === 'rejected');

  const actorRaw = (cancelEv?.actorRole || '').toUpperCase();
  const cancelledBy =
    actorRaw === 'ADMIN' ? 'ADMIN' : actorRaw === 'CUSTOMER' ? 'CUSTOMER' : 'SELLER';

  const refundEligible =
    order.paymentStatus === 'collected' ||
    order.paymentStatus === 'settled' ||
    order.paymentStatus === 'refunded' ||
    order.paymentStatus === 'partially_refunded';

  return {
    cancelledBy,
    reason:
      cancelEv?.reason ||
      (order.status === 'rejected'
        ? 'Order rejected by partner before preparation'
        : 'Order cancelled'),
    cancelledAt: cancelEv?.timestamp || order.updatedAt,
    refundEligible,
  };
}

export interface DeliveryAddressParts {
  line: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  /** "City · pincode" for compact cells. */
  area: string;
  recipientName: string;
  recipientPhone: string;
}

/**
 * An admin order's delivery address. The server stores `{ addressLine, city, state, pincode }`
 * (GET /api/admin/orders); legacy location keys are read as a fallback. Null for pickup.
 */
export function getDeliveryAddressParts(order: Order): DeliveryAddressParts | null {
  if (order.fulfilmentMode === 'PICKUP') return null;
  const raw = (order.deliveryAddress ?? {}) as unknown as Record<string, unknown>;
  const str = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string).trim() : '');
  const city = str('city') || str('villageName');
  const pincode = str('pincode') || order.villageId || '';
  return {
    line: str('addressLine') || str('addressLine1'),
    landmark: str('landmark'),
    city,
    state: str('state'),
    pincode,
    area: [city, pincode].filter(Boolean).join(' · '),
    recipientName: str('recipientName'),
    recipientPhone: str('recipientPhone'),
  };
}

export function getOrderPrimaryVertical(order: Order): string {
  const first = order.items[0]?.catalogueType;
  return first ? first.toUpperCase() : 'FOOD';
}

export function getDefaultRefundMethod(paymentMethod: PaymentMethod): RefundMethod {
  if (paymentMethod === 'SELLER_UPI') return 'ORIGINAL_UPI';
  if (paymentMethod === 'UDHAR') return 'UDHAR_REVERSAL';
  return 'BANK_TRANSFER';
}
