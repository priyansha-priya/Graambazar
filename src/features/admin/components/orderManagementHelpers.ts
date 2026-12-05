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
import { BadgeVariant } from '../../../components/ui/Badge';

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

export const WORKFLOW_STATUS_OPTIONS: ReadonlyArray<WorkflowStatusOption> = [
  {
    key: 'new',
    label: 'New',
    shortLabel: 'New',
    description: 'Newly placed order awaiting initial review',
    variant: 'info',
    bgClass: 'bg-indigo-50 dark:bg-indigo-500/15',
    textClass: 'text-indigo-800 dark:text-indigo-300',
    borderClass: 'border-indigo-200 dark:border-indigo-500/40',
    dotClass: 'bg-indigo-600',
    hoverClass: 'hover:bg-indigo-100 dark:hover:bg-indigo-500/20',
  },
  {
    key: 'pending',
    label: 'Pending',
    shortLabel: 'Pending',
    description: 'Pending confirmation or payment verification',
    variant: 'warning',
    bgClass: 'bg-warning-soft',
    textClass: 'text-warning-ink',
    borderClass: 'border-warning-line',
    dotClass: 'bg-warning-fill',
    hoverClass: 'hover:bg-warning-soft/70',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    description: 'Accepted by merchant store',
    variant: 'info',
    bgClass: 'bg-info-soft',
    textClass: 'text-info-ink',
    borderClass: 'border-info-line',
    dotClass: 'bg-info-fill',
    hoverClass: 'hover:bg-info-soft/70',
  },
  {
    key: 'preparing',
    label: 'Preparing',
    shortLabel: 'Preparing',
    description: 'Items being cooked or packed',
    variant: 'warning',
    bgClass: 'bg-orange-100 dark:bg-orange-500/15',
    textClass: 'text-orange-800 dark:text-orange-300',
    borderClass: 'border-orange-300 dark:border-orange-500/40',
    dotClass: 'bg-orange-600',
    hoverClass: 'hover:bg-orange-200/70 dark:hover:bg-orange-500/25',
  },
  {
    key: 'ready',
    label: 'Ready',
    shortLabel: 'Ready',
    description: 'Ready for pickup or runner dispatch',
    variant: 'info',
    bgClass: 'bg-teal-100 dark:bg-teal-500/15',
    textClass: 'text-teal-800 dark:text-teal-300',
    borderClass: 'border-teal-300 dark:border-teal-500/40',
    dotClass: 'bg-teal-600',
    hoverClass: 'hover:bg-teal-200/70 dark:hover:bg-teal-500/25',
  },
  {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    shortLabel: 'Out for Delivery',
    description: 'Dispatched with runner towards village landmark',
    variant: 'info',
    bgClass: 'bg-purple-100 dark:bg-purple-500/15',
    textClass: 'text-purple-800 dark:text-purple-300',
    borderClass: 'border-purple-300 dark:border-purple-500/40',
    dotClass: 'bg-purple-600',
    hoverClass: 'hover:bg-purple-200/70 dark:hover:bg-purple-500/25',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Successfully handed over to customer',
    variant: 'success',
    bgClass: 'bg-success-soft',
    textClass: 'text-success-ink',
    borderClass: 'border-success-line',
    dotClass: 'bg-success-fill',
    hoverClass: 'hover:bg-success-soft/70',
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    description: 'Order stopped with cancellation reason',
    variant: 'error',
    bgClass: 'bg-error-soft',
    textClass: 'text-error-ink',
    borderClass: 'border-error-line',
    dotClass: 'bg-error-fill',
    hoverClass: 'hover:bg-error-soft/70',
    requiresConfirmation: true,
  },
  {
    key: 'returned',
    label: 'Returned',
    shortLabel: 'Returned',
    description: 'Items returned after delivery',
    variant: 'warning',
    bgClass: 'bg-rose-100 dark:bg-rose-500/15',
    textClass: 'text-rose-800 dark:text-rose-300',
    borderClass: 'border-rose-300 dark:border-rose-500/40',
    dotClass: 'bg-rose-600',
    hoverClass: 'hover:bg-rose-200/70 dark:hover:bg-rose-500/25',
    requiresConfirmation: true,
  },
  {
    key: 'refunded',
    label: 'Refunded',
    shortLabel: 'Refunded',
    description: 'Customer refund processed & settled',
    variant: 'success',
    bgClass: 'bg-success-soft',
    textClass: 'text-success-ink',
    borderClass: 'border-success-line',
    dotClass: 'bg-success-fill',
    hoverClass: 'hover:bg-success-line/40',
    requiresConfirmation: true,
  },
];

export const ORDER_STATUS_META: Record<OrderStatus, StatusStyleTokens> = {
  placed: {
    label: 'New',
    shortLabel: 'New',
    variant: 'info',
    bgClass: 'bg-indigo-50 dark:bg-indigo-500/15',
    textClass: 'text-indigo-800 dark:text-indigo-300',
    borderClass: 'border-indigo-200 dark:border-indigo-500/40',
    dotClass: 'bg-indigo-600',
    hoverClass: 'hover:bg-indigo-100 dark:hover:bg-indigo-500/20',
  },
  pending: {
    label: 'Pending',
    shortLabel: 'Pending',
    variant: 'warning',
    bgClass: 'bg-warning-soft',
    textClass: 'text-warning-ink',
    borderClass: 'border-warning-line',
    dotClass: 'bg-warning-fill',
    hoverClass: 'hover:bg-warning-soft/70',
  },
  accepted: {
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    variant: 'info',
    bgClass: 'bg-info-soft',
    textClass: 'text-info-ink',
    borderClass: 'border-info-line',
    dotClass: 'bg-info-fill',
    hoverClass: 'hover:bg-info-soft/70',
  },
  preparing: {
    label: 'Preparing',
    shortLabel: 'Preparing',
    variant: 'warning',
    bgClass: 'bg-orange-100 dark:bg-orange-500/15',
    textClass: 'text-orange-800 dark:text-orange-300',
    borderClass: 'border-orange-300 dark:border-orange-500/40',
    dotClass: 'bg-orange-600',
    hoverClass: 'hover:bg-orange-200/70 dark:hover:bg-orange-500/25',
  },
  ready_for_pickup: {
    label: 'Ready (Pickup)',
    shortLabel: 'Ready',
    variant: 'info',
    bgClass: 'bg-teal-100 dark:bg-teal-500/15',
    textClass: 'text-teal-800 dark:text-teal-300',
    borderClass: 'border-teal-300 dark:border-teal-500/40',
    dotClass: 'bg-teal-600',
    hoverClass: 'hover:bg-teal-200/70 dark:hover:bg-teal-500/25',
  },
  ready_for_delivery: {
    label: 'Ready (Delivery)',
    shortLabel: 'Ready',
    variant: 'info',
    bgClass: 'bg-teal-100 dark:bg-teal-500/15',
    textClass: 'text-teal-800 dark:text-teal-300',
    borderClass: 'border-teal-300 dark:border-teal-500/40',
    dotClass: 'bg-teal-600',
    hoverClass: 'hover:bg-teal-200/70 dark:hover:bg-teal-500/25',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    shortLabel: 'Out for Delivery',
    variant: 'info',
    bgClass: 'bg-purple-100 dark:bg-purple-500/15',
    textClass: 'text-purple-800 dark:text-purple-300',
    borderClass: 'border-purple-300 dark:border-purple-500/40',
    dotClass: 'bg-purple-600',
    hoverClass: 'hover:bg-purple-200/70 dark:hover:bg-purple-500/25',
  },
  completed: {
    label: 'Delivered',
    shortLabel: 'Delivered',
    variant: 'success',
    bgClass: 'bg-success-soft',
    textClass: 'text-success-ink',
    borderClass: 'border-success-line',
    dotClass: 'bg-success-fill',
    hoverClass: 'hover:bg-success-soft/70',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    variant: 'error',
    bgClass: 'bg-error-soft',
    textClass: 'text-error-ink',
    borderClass: 'border-error-line',
    dotClass: 'bg-error-fill',
    hoverClass: 'hover:bg-error-soft/70',
  },
  rejected: {
    label: 'Rejected',
    shortLabel: 'Rejected',
    variant: 'error',
    bgClass: 'bg-error-soft',
    textClass: 'text-error-ink',
    borderClass: 'border-error-line',
    dotClass: 'bg-error-fill',
    hoverClass: 'hover:bg-error-soft/70',
  },
  delivery_failed: {
    label: 'Delivery Failed',
    shortLabel: 'Delivery Failed',
    variant: 'error',
    bgClass: 'bg-error-soft',
    textClass: 'text-error-ink',
    borderClass: 'border-error-line',
    dotClass: 'bg-error-fill',
    hoverClass: 'hover:bg-error-soft/70',
  },
  returned: {
    label: 'Returned',
    shortLabel: 'Returned',
    variant: 'warning',
    bgClass: 'bg-rose-100 dark:bg-rose-500/15',
    textClass: 'text-rose-800 dark:text-rose-300',
    borderClass: 'border-rose-300 dark:border-rose-500/40',
    dotClass: 'bg-rose-600',
    hoverClass: 'hover:bg-rose-200/70 dark:hover:bg-rose-500/25',
  },
  refunded: {
    label: 'Refunded',
    shortLabel: 'Refunded',
    variant: 'success',
    bgClass: 'bg-success-soft',
    textClass: 'text-success-ink',
    borderClass: 'border-success-line',
    dotClass: 'bg-success-fill',
    hoverClass: 'hover:bg-success-line/40',
  },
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
  UDHAR: 'Village Udhari Credit',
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
 * (GET /api/admin/orders); older village-style keys are read as a fallback. Null for pickup.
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
