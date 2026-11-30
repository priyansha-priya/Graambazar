import React, { useEffect, useState } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { useAuth } from '../../contexts/AuthContext';
import { QuickQuote } from '../../types/quick';
import { requestQuickQuote, placeQuickOrder } from './quickCheckoutApi';
import { formatINR } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, Loader2, MapPin } from 'lucide-react';

export interface CheckoutViewProps {
  onBackToCart: () => void;
  onOrderSuccess: (orderNumber: string) => void;
  onChooseLocation: () => void;
  onRequireAuth: (verifyPhone?: boolean) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onBackToCart, onOrderSuccess, onChooseLocation, onRequireAuth }) => {
  const { quickItems, quickStore, clearCart } = useCart();
  const { location, savedAddresses, addressesLoading, addressError } = useLocation();
  const { authUser, dbProfile, authLoading, needsPhoneVerification } = useAuth();
  const [quote, setQuote] = useState<QuickQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [confirmedStoreId, setConfirmedStoreId] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const selectedAddress = savedAddresses.find((address) => address.id === location?.savedAddressId) || savedAddresses.find((address) => address.isDefault);

  useEffect(() => {
    if (!location || !quickItems.length) return;
    let active = true;
    setLoadingQuote(true); setError('');
    void requestQuickQuote(location, quickItems).then((next) => {
      if (active) { setQuote(next); setConfirmedStoreId(next.store && next.store.id === quickStore?.id ? next.store.id : ''); }
    }).catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to refresh the checkout quote.'); })
      .finally(() => { if (active) setLoadingQuote(false); });
    return () => { active = false; };
  }, [location, quickItems, quickStore?.id, refreshKey]);

  const placeOrder = async () => {
    if (!authUser) { onRequireAuth(); return; }
    if (needsPhoneVerification) { setError('Verify your phone number before placing an order.'); return; }
    if (!quote?.canCheckout || !quote.store || !selectedAddress || confirmedStoreId !== quote.store.id) return;
    setSubmitting(true); setError('');
    try {
      const order = await placeQuickOrder({
        sellerId: quote.store.id,
        customerName: selectedAddress.recipientName,
        customerPhone: selectedAddress.recipientPhone,
        deliveryAddress: {
          addressLine: selectedAddress.addressLine,
          landmark: selectedAddress.landmark,
          locality: selectedAddress.locality,
          city: selectedAddress.city,
          district: selectedAddress.district,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          latitude: selectedAddress.latitude ?? undefined,
          longitude: selectedAddress.longitude ?? undefined,
        },
        deliveryNote: deliveryNote.trim() || undefined,
        items: quickItems.map(({ productId, quantity }) => ({ productId, quantity })),
      });
      clearCart();
      onOrderSuccess(order.orderNumber);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to place your order. Refresh the quote and try again.'); }
    finally { setSubmitting(false); }
  };

  if (!quickItems.length) return <div className="mx-auto max-w-xl p-6 text-center"><h1 className="text-xl font-bold">Your cart is empty</h1><Button variant="primary" className="mt-4" onClick={onBackToCart}>Back to cart</Button></div>;

  const quoteStoreChanged = Boolean(quote?.store && quickStore?.id !== quote.store.id);
  return <main className="mx-auto max-w-3xl px-4 py-6 text-left">
    <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4"/>} onClick={onBackToCart}>Back to cart</Button>
    <h1 className="mt-4 text-2xl font-bold">Checkout</h1>
    {!authUser && !authLoading && <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Sign in is required to place an order. Your cart will be kept.<Button variant="outline" className="ml-3" onClick={() => onRequireAuth()}>Sign in</Button></div>}
    {needsPhoneVerification && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Verify your phone number to place this order.<Button variant="outline" className="ml-3" onClick={() => onRequireAuth(true)}>Verify phone</Button></p>}
    <section className="mt-5 rounded-2xl border bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Delivery address</h2><p className="text-xs text-slate-500">Delivery coverage is checked by the backend.</p></div><Button variant="outline" size="sm" onClick={onChooseLocation}><MapPin className="mr-1 inline h-4 w-4"/>Add or change</Button></div>
      {addressesLoading ? <p className="mt-3 text-sm">Loading saved addresses…</p> : addressError ? <p role="alert" className="mt-3 text-sm text-red-700">{addressError}</p> : savedAddresses.length ? <div className="mt-3 space-y-2">{savedAddresses.map((address) => <button key={address.id} type="button" onClick={onChooseLocation} className={`w-full rounded-xl border p-3 text-left ${selectedAddress?.id === address.id ? 'border-green-700 bg-green-50' : 'border-slate-200'}`}><span className="font-semibold">{address.recipientName} · {address.addressLabel}</span><span className="block text-sm">{address.addressLine}, {address.city} {address.pincode}</span><span className="text-xs text-slate-500">+91 {address.recipientPhone}</span>{selectedAddress?.id === address.id && <span className="ml-2 text-xs text-green-800">Current</span>}</button>)}</div> : <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">No saved address yet. Add one to your account before checkout.<Button variant="outline" className="ml-3" onClick={onChooseLocation}>Add address</Button></div>}
      {selectedAddress && <label className="mt-4 block text-sm font-medium">Delivery note (optional)<input value={deliveryNote} onChange={(event) => setDeliveryNote(event.target.value)} maxLength={250} className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="Instructions for the delivery partner"/></label>}
    </section>
    <section className="mt-4 rounded-2xl border bg-white p-4 sm:p-5"><h2 className="font-bold">Payment</h2><p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">Cash on delivery</p></section>
    <section className="mt-4 rounded-2xl border bg-white p-4 sm:p-5"><h2 className="font-bold">Server quote</h2>{loadingQuote ? <p className="mt-3 flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin"/>Refreshing prices, stock and fees…</p> : error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}<button type="button" className="ml-2 underline" onClick={() => { setError(''); setRefreshKey((value) => value + 1); }}>Retry quote</button></p> : quote?.serviceable === false ? <p className="mt-3 text-sm text-amber-800">{quote.reason}</p> : quote ? <>
      {quoteStoreChanged && <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The quote is from {quote.store?.name}, while your cart was started at {quickStore?.name}. Confirm this serving store to continue.<Button variant="outline" size="sm" className="mt-2 block" onClick={() => setConfirmedStoreId(quote.store?.id || '')}>Confirm serving store</Button></div>}
      <ul className="mt-3 divide-y">{quote.items?.map((line) => <li key={line.productId} className="flex justify-between gap-3 py-2 text-sm"><span>{line.name || 'Item'} × {line.quantity}{line.issues.length > 0 && <span className="block text-xs text-red-700">{line.issues.join(', ').replaceAll('_', ' ')}</span>}</span><span>{line.lineTotalPaise == null ? 'Unavailable' : formatINR(line.lineTotalPaise)}</span></li>)}</ul>
      <dl className="mt-2 space-y-2 border-t pt-3 text-sm"><div className="flex justify-between"><dt>Items</dt><dd>{formatINR(quote.itemSubtotalPaise || 0)}</dd></div><div className="flex justify-between"><dt>Delivery + handling + small cart + packaging</dt><dd>{formatINR((quote.fees?.deliveryFeePaise || 0) + (quote.fees?.handlingFeePaise || 0) + (quote.fees?.smallCartFeePaise || 0) + (quote.fees?.packagingFeePaise || 0))}</dd></div><div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{formatINR(quote.totalPaise || 0)}</dd></div></dl>
      {quote.nudge && <p className="mt-2 text-sm text-green-800">{quote.nudge}</p>}
    </> : <p className="mt-2 text-sm text-slate-600">Enter a delivery location to get a quote.</p>}</section>
    <Button variant="primary" fullWidth className="mt-4" isLoading={submitting} disabled={!authUser || authLoading || needsPhoneVerification || !selectedAddress || loadingQuote || Boolean(error) || !quote?.canCheckout || !quote.store || confirmedStoreId !== quote.store.id} onClick={() => void placeOrder()}>Place COD order</Button>
  </main>;
};
