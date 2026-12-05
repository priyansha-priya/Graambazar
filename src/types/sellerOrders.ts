/** `GET /api/seller/my-stores` item. */
export interface ManagedStore {
  id: string;
  name: string;
  status: string;
  isPaused: boolean;
  city: string;
  locality: string | null;
  addressLine: string;
  pincode: string;
  contactPhone: string;
  /** True for the store's owner; false when an admin opens it for support. */
  isOwner: boolean;
  /** Primary vertical first. */
  verticals: string[];
  /** Display name of the primary vertical, e.g. "Food & Restaurants". */
  primaryVerticalName: string | null;
  offersDelivery: boolean;
  offersPickup: boolean;
}

/** A button the shop may press now (from the server's vertical rules). */
export interface SellerAction {
  status: string;
  label: string;
  needsReason: boolean;
  tone: 'primary' | 'danger';
}

/** `GET /api/seller/:sellerCode/orders` item (fields the orders queue uses). */
export interface SellerOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfilmentMode: 'DELIVERY' | 'PICKUP';
  deliveryAddress?: { addressLine?: string; landmark?: string; locality?: string; city?: string; pincode?: string };
  deliveryNote?: string;
  deliveryDistanceKm?: number;
  vertical: string;
  orderFlow: 'STANDARD' | 'QUICK_COMMERCE';
  status: string;
  statusLabel: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPaise: number;
  /** The shop runner taking a delivery order (`assign-runner`). */
  assignedRunnerId?: string;
  assignedRunnerName?: string;
  acceptDeadlineAt?: string;
  cancellation?: { cancelledBy: string; reason: string; cancelledAt: string };
  items: Array<{
    id: string;
    productName: string;
    variantLabel?: string;
    selectedOptions: Array<{ groupName: string; optionLabel: string }>;
    requestedQuantity: number;
    requestedUnitLabel: string;
    lineTotalPaise: number;
    customerNote?: string;
  }>;
  nextActions: SellerAction[];
  /** The steps the customer sees; a stopped step carries the cancel / reject reason. */
  progress: Array<{ status: string; label: string; state: 'done' | 'current' | 'upcoming' | 'stopped'; at?: string; reason?: string }>;
  createdAt: string;
  updatedAt: string;
}

/** Queue tabs, by status (display grouping only; actions come from `nextActions`). */
export const SELLER_ORDER_GROUPS = {
  NEW: ['placed', 'pending'],
  IN_PROGRESS: ['accepted', 'preparing'],
  READY: ['ready_for_delivery', 'ready_for_pickup', 'out_for_delivery'],
  DONE: ['completed', 'returned', 'refunded'],
  CANCELLED: ['cancelled', 'rejected', 'delivery_failed'],
} as const;

export type SellerOrderGroup = keyof typeof SELLER_ORDER_GROUPS;

export const sellerOrderGroup = (status: string): SellerOrderGroup =>
  (Object.keys(SELLER_ORDER_GROUPS) as SellerOrderGroup[]).find((g) =>
    (SELLER_ORDER_GROUPS[g] as readonly string[]).includes(status)
  ) ?? 'IN_PROGRESS';
