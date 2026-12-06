/**
 * One cart per vertical (Quick, Food, Apparel, …). Each cart holds one shop (or quick store) and
 * the lines the customer picked. Lines store ids and quantities plus display labels only:
 * prices, fees and totals always come from the server quote.
 */

export type VerticalKind = 'QUICK' | 'STORES';
export type FulfilmentMode = 'DELIVERY' | 'PICKUP';

export interface CartVertical {
  id: string;
  name: string;
  kind: VerticalKind;
}

export interface CartShop {
  id: string;
  name: string;
}

export interface CartQuantityRules {
  min: number;
  step: number;
  /** Decimals allowed (0 for whole units). */
  precision: number;
  max?: number;
}

export interface CartLine {
  /** productId + variantId + option ids: the same item with other choices is another line. */
  key: string;
  productId: string;
  variantId?: string;
  optionItemIds: string[];
  quantity: number;
  /** Display only. */
  name: string;
  /** Display only: pack size, size or chosen add-ons. */
  detail?: string;
  rules: CartQuantityRules;
}

export interface VerticalCart {
  vertical: CartVertical;
  shop: CartShop;
  lines: CartLine[];
  fulfilmentMode: FulfilmentMode;
  updatedAt: string;
}

export type NewCartLine = Omit<CartLine, 'key'>;

export function cartLineKey(line: Pick<CartLine, 'productId' | 'variantId' | 'optionItemIds'>): string {
  return [line.productId, line.variantId ?? '', [...line.optionItemIds].sort().join(',')].join('|');
}

/** Clamps a quantity to the line's rules (0 means remove). */
export function clampQuantity(quantity: number, rules: CartQuantityRules): number {
  if (quantity < rules.min - 1e-9) return 0;
  const factor = 10 ** rules.precision;
  const rounded = Math.round(quantity * factor) / factor;
  return rules.max !== undefined ? Math.min(rounded, rules.max) : rounded;
}

export const cartItemCount = (cart: VerticalCart | undefined) =>
  cart ? cart.lines.reduce((sum, line) => sum + (line.rules.precision > 0 ? 1 : line.quantity), 0) : 0;

/** The server quote of a cart, the same shape for every vertical. */
export interface CartQuote {
  /** False when nothing can be priced for this location (e.g. no quick store serves it). */
  serviceable: boolean;
  reason?: string;
  /** The seller to send to POST /api/orders. */
  orderSellerId: string;
  /** Quick commerce: the store that serves the address now, when it differs from the cart's. */
  storeChanged?: CartShop;
  offersDelivery: boolean;
  offersPickup: boolean;
  lines: Record<string, { unitPricePaise?: number; lineTotalPaise?: number; problems: string[] }>;
  /** Problems about the whole cart (shop closed, does not deliver here, …). */
  cartProblems: string[];
  itemSubtotalPaise: number;
  fees: Array<{ label: string; amountPaise: number }>;
  totalPaise: number;
  /** "Add ₹X for free delivery", "Add ₹X to reach the minimum order". */
  nudges: string[];
  /** How much more (in items) gets free delivery, from the server; 0 when it is free or not offered. */
  freeDeliveryRemainingPaise: number;
  canPlaceOrder: boolean;
}
