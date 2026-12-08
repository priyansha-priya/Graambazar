/** An order as returned by `GET /api/orders` (the signed-in customer's own orders). */
export interface CustomerOrder {
  id: string;
  /** TZ-2026-0153 (orders from before the rename keep GB-…). */
  orderNumber: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  fulfilmentMode: 'DELIVERY' | 'PICKUP';
  deliveryAddress?: {
    addressLine?: string;
    landmark?: string;
    locality?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  deliveryNote?: string;
  vertical: string;
  orderFlow: 'STANDARD' | 'QUICK_COMMERCE';
  status: string;
  statusLabel: string;
  paymentMethod: string;
  paymentStatus: string;
  itemSubtotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  taxPaise: number;
  handlingFeePaise?: number;
  smallCartFeePaise?: number;
  totalPaise: number;
  /** Food orders: the shop must accept before this time. */
  acceptDeadlineAt?: string;
  cancellation?: { cancelledBy: string; reason: string; cancelledAt: string; refundEligible: boolean };
  /** Refunds on this order, newest first (older servers leave it out). */
  refunds?: Array<{ amountPaise: number; status: 'IN_PROGRESS' | 'DONE' | 'NOT_DONE'; updatedAt: string }>;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    variantLabel?: string;
    selectedOptions: Array<{ groupName: string; optionLabel: string; priceDeltaPaise: number }>;
    unitPricePaise: number;
    requestedQuantity: number;
    requestedUnitLabel: string;
    lineTotalPaise: number;
    customerNote?: string;
  }>;
  progress: Array<{
    status: string;
    label: string;
    state: 'done' | 'current' | 'upcoming' | 'stopped';
    at?: string;
    reason?: string;
  }>;
  canCancel: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Orders that are finished one way or another (shown under "Past"). */
const FINISHED = new Set(['completed', 'cancelled', 'rejected', 'delivery_failed', 'returned', 'refunded']);

export const isActiveOrder = (order: Pick<CustomerOrder, 'status'>) => !FINISHED.has(order.status);
