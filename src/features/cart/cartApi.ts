import type { LocationContextValue } from '../../contexts/LocationContext';
import type { QuickQuote } from '../../types/quick';
import { formatINR } from '../../utils/currency';
import type { CartQuote, VerticalCart } from './cartTypes';

/**
 * Server quotes and order placement for any vertical's cart. Quick carts are priced by
 * POST /api/checkout/quote (the serving store is chosen by the server), shop carts by
 * POST /api/checkout/shop-quote; both become the same CartQuote shape. Only ids and quantities
 * are sent: every price, fee and total shown comes from these replies.
 */

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal, fallback = 'Request failed.'): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || fallback);
  return data;
}

const locationBody = (location: LocationContextValue) => ({
  pincode: location.pincode,
  latitude: location.latitude,
  longitude: location.longitude,
  city: location.city,
  state: location.state,
});

const lineItems = (cart: VerticalCart) =>
  cart.lines.map((line) => ({
    productId: line.productId,
    variantId: line.variantId,
    quantity: line.quantity,
    optionItemIds: line.optionItemIds,
  }));

/** "OUT_OF_STOCK" → "Out of stock". */
const humanize = (code: string) => {
  const text = code.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

interface ShopQuoteResponse {
  shop: { id: string; name: string; acceptingOrders: boolean; offersDelivery: boolean; offersPickup: boolean; minimumOrderPaise: number };
  lines: Array<{ index: number; unitPricePaise: number; lineTotalPaise: number }>;
  problems: Array<{ index?: number; message: string }>;
  itemSubtotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  totalPaise: number;
  minOrderShortfallPaise: number;
  addForFreeDeliveryPaise: number;
  canPlaceOrder: boolean;
}

async function quoteShopCart(cart: VerticalCart, location: LocationContextValue | null, signal?: AbortSignal): Promise<CartQuote> {
  const delivery = cart.fulfilmentMode === 'DELIVERY';
  const q = await postJson<ShopQuoteResponse>(
    '/api/checkout/shop-quote',
    {
      sellerId: cart.shop.id,
      fulfilmentMode: cart.fulfilmentMode,
      location: delivery && location ? locationBody(location) : undefined,
      items: lineItems(cart),
    },
    signal,
    'Unable to price your cart.'
  );
  const lines: CartQuote['lines'] = {};
  cart.lines.forEach((line, index) => {
    const priced = q.lines.find((l) => l.index === index);
    lines[line.key] = {
      unitPricePaise: priced?.unitPricePaise,
      lineTotalPaise: priced?.lineTotalPaise,
      problems: q.problems.filter((p) => p.index === index).map((p) => p.message),
    };
  });
  const nudges: string[] = [];
  if (q.minOrderShortfallPaise > 0) {
    nudges.push(`Add ${formatINR(q.minOrderShortfallPaise)} more to reach the ${formatINR(q.shop.minimumOrderPaise)} minimum order.`);
  }
  if (q.addForFreeDeliveryPaise > 0) nudges.push(`Add ${formatINR(q.addForFreeDeliveryPaise)} more for free delivery.`);
  return {
    serviceable: true,
    orderSellerId: q.shop.id,
    offersDelivery: q.shop.offersDelivery,
    offersPickup: q.shop.offersPickup,
    lines,
    cartProblems: q.problems.filter((p) => p.index === undefined).map((p) => p.message),
    itemSubtotalPaise: q.itemSubtotalPaise,
    fees: [
      ...(delivery ? [{ label: 'Delivery', amountPaise: q.deliveryFeePaise }] : []),
      ...(q.packagingFeePaise > 0 ? [{ label: 'Packaging', amountPaise: q.packagingFeePaise }] : []),
    ],
    totalPaise: q.totalPaise,
    nudges,
    freeDeliveryRemainingPaise: delivery ? q.addForFreeDeliveryPaise : 0,
    canPlaceOrder: q.canPlaceOrder,
  };
}

async function quoteQuickCart(cart: VerticalCart, location: LocationContextValue, signal?: AbortSignal): Promise<CartQuote> {
  const q = await postJson<QuickQuote>(
    '/api/checkout/quote',
    { location: locationBody(location), items: cart.lines.map(({ productId, quantity }) => ({ productId, quantity })) },
    signal,
    'Unable to quote your cart.'
  );
  const lines: CartQuote['lines'] = {};
  for (const line of cart.lines) {
    const priced = q.items?.find((i) => i.productId === line.productId);
    lines[line.key] = {
      unitPricePaise: priced?.unitPricePaise ?? undefined,
      lineTotalPaise: priced?.lineTotalPaise ?? undefined,
      problems: (priced?.issues ?? []).map(humanize),
    };
  }
  const fees = q.fees;
  return {
    serviceable: q.serviceable,
    reason: q.reason,
    orderSellerId: q.store?.id ?? cart.shop.id,
    storeChanged: q.store && q.store.id !== cart.shop.id ? { id: q.store.id, name: q.store.name } : undefined,
    offersDelivery: true,
    offersPickup: false,
    lines,
    cartProblems: q.serviceable ? [] : [q.reason || 'Instant delivery is not available here.'],
    itemSubtotalPaise: q.itemSubtotalPaise ?? 0,
    fees: fees
      ? [
          { label: 'Delivery', amountPaise: fees.deliveryFeePaise },
          { label: 'Handling', amountPaise: fees.handlingFeePaise },
          { label: 'Small cart fee', amountPaise: fees.smallCartFeePaise },
          { label: 'Packaging', amountPaise: fees.packagingFeePaise },
        ].filter((fee) => fee.label === 'Delivery' || fee.amountPaise > 0)
      : [],
    totalPaise: q.totalPaise ?? 0,
    nudges: q.nudge ? [q.nudge] : [],
    freeDeliveryRemainingPaise: fees?.amountForFreeDeliveryPaise ?? 0,
    canPlaceOrder: Boolean(q.serviceable && q.canCheckout),
  };
}

/** The server quote for a cart; `null` when a delivery location is needed first. */
export async function requestCartQuote(
  cart: VerticalCart,
  location: LocationContextValue | null,
  signal?: AbortSignal
): Promise<CartQuote | null> {
  if (cart.vertical.kind === 'QUICK') return location ? quoteQuickCart(cart, location, signal) : null;
  if (cart.fulfilmentMode === 'DELIVERY' && !location) return null;
  return quoteShopCart(cart, location, signal);
}

export interface PlaceOrderDetails {
  sellerId: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: Record<string, unknown>;
  deliveryNote?: string;
}

/** Places a cash-on-delivery order for the cart; the server prices it again. */
export async function placeCartOrder(cart: VerticalCart, details: PlaceOrderDetails): Promise<{ orderNumber: string }> {
  const delivery = cart.vertical.kind === 'QUICK' || cart.fulfilmentMode === 'DELIVERY';
  const data = await postJson<{ order: { orderNumber: string } }>(
    '/api/orders',
    {
      ...details,
      deliveryAddress: delivery ? details.deliveryAddress : undefined,
      fulfilmentMode: delivery ? 'DELIVERY' : 'PICKUP',
      paymentMethod: 'COD',
      items: lineItems(cart),
    },
    undefined,
    'Unable to place your order.'
  );
  return data.order;
}
