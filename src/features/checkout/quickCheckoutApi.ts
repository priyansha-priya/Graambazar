import { LocationContextValue } from '../../contexts/LocationContext';
import { QuickCartItem, QuickQuote } from '../../types/quick';

export async function requestQuickQuote(location: LocationContextValue, items: QuickCartItem[]): Promise<QuickQuote> {
  const response = await fetch('/api/checkout/quote', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      location: { pincode: location.pincode, latitude: location.latitude, longitude: location.longitude, city: location.city, state: location.state },
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to quote your cart.');
  return data as QuickQuote;
}

export async function placeQuickOrder(input: {
  sellerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: Record<string, unknown>;
  deliveryNote?: string;
  items: Array<{ productId: string; quantity: number }>;
}): Promise<{ id: string; orderNumber: string }> {
  const response = await fetch('/api/orders', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, fulfilmentMode: 'DELIVERY', paymentMethod: 'COD' }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to place your order.');
  return data.order as { id: string; orderNumber: string };
}
