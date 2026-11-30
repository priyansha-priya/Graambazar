import React, { useRef, useState } from 'react';
import { ArrowLeft, Banknote, CreditCard, MapPin, Store } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { formatINR } from '../../utils/currency';
import { AddressSkeleton, InlineSkeleton } from '../../components/feedback/Skeletons';
import { placeCartOrder } from '../cart/cartApi';
import { useCartQuote } from '../cart/useCartQuote';
import { QuoteSummary } from '../cart/CartView';

export interface CheckoutViewProps {
  /** The vertical (home tab) whose cart is checked out. */
  verticalId: string;
  onBackToCart: () => void;
  onOrderSuccess: (orderNumber: string) => void;
  onChooseLocation: () => void;
  onRequireAuth: (verifyPhone?: boolean) => void;
}

/** Checkout for one vertical's cart: address or pickup, cash on delivery, server total. */
export const CheckoutView: React.FC<CheckoutViewProps> = ({
  verticalId,
  onBackToCart,
  onOrderSuccess,
  onChooseLocation,
  onRequireAuth,
}) => {
  const { getCart, clearCart, setShop } = useCart();
  const { location, savedAddresses, addressesLoading, addressError } = useLocation();
  const { authUser, authLoading, needsPhoneVerification } = useAuth();
  const cart = getCart(verticalId);
  const { quote, loading, error, retry } = useCartQuote(cart, location);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [note, setNote] = useState('');
  const inFlight = useRef(false);

  if (!cart) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <h1 className="text-xl font-bold text-[#1F2937]">Your cart is empty</h1>
        <Button variant="primary" className="mt-4" onClick={onBackToCart}>
          Back to cart
        </Button>
      </main>
    );
  }

  const delivery = cart.vertical.kind === 'QUICK' || cart.fulfilmentMode === 'DELIVERY';
  const selectedAddress =
    savedAddresses.find((a) => a.id === location?.savedAddressId) ?? savedAddresses.find((a) => a.isDefault);
  const ready =
    Boolean(authUser) &&
    !authLoading &&
    !needsPhoneVerification &&
    (!delivery || Boolean(selectedAddress)) &&
    Boolean(quote?.canPlaceOrder) &&
    !quote?.storeChanged &&
    !loading &&
    !error;

  const placeOrder = async () => {
    if (!authUser) return onRequireAuth();
    if (needsPhoneVerification) return onRequireAuth(true);
    if (!ready || !quote || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const order = await placeCartOrder(cart, {
        sellerId: quote.orderSellerId,
        customerName: delivery ? selectedAddress?.recipientName : undefined,
        customerPhone: delivery ? selectedAddress?.recipientPhone : undefined,
        deliveryAddress:
          delivery && selectedAddress
            ? {
                addressLine: selectedAddress.addressLine,
                landmark: selectedAddress.landmark,
                locality: selectedAddress.locality,
                city: selectedAddress.city,
                district: selectedAddress.district,
                state: selectedAddress.state,
                pincode: selectedAddress.pincode,
                latitude: selectedAddress.latitude ?? undefined,
                longitude: selectedAddress.longitude ?? undefined,
              }
            : undefined,
        deliveryNote: note.trim() || undefined,
      });
      clearCart(verticalId);
      onOrderSuccess(order.orderNumber);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place your order. Please try again.');
      retry();
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5 pb-28 text-left">
      <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBackToCart}>
        Back to cart
      </Button>
      <h1 className="mt-4 text-2xl font-bold text-[#1F2937]">Checkout</h1>
      <p className="text-sm text-[#6B7280]">
        {cart.vertical.name} order from <strong>{cart.shop.name}</strong>
      </p>

      {!authUser && !authLoading && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Sign in to place your order. Your cart will be kept.
          <Button variant="outline" size="sm" onClick={() => onRequireAuth()}>
            Sign in
          </Button>
        </div>
      )}
      {authUser && needsPhoneVerification && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Verify your mobile number to place this order.
          <Button variant="outline" size="sm" onClick={() => onRequireAuth(true)}>
            Verify phone
          </Button>
        </div>
      )}

      <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
        {delivery ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-[#1F2937]">Delivery address</h2>
              <Button variant="outline" size="sm" leftIcon={<MapPin className="h-4 w-4" />} onClick={onChooseLocation}>
                Add or change
              </Button>
            </div>
            {addressesLoading ? (
              <AddressSkeleton />
            ) : addressError ? (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {addressError}
              </p>
            ) : selectedAddress ? (
              <div className="mt-3 rounded-xl border border-[#218838] bg-[#E8F5E9] p-3 text-sm">
                <p className="font-semibold">
                  {selectedAddress.recipientName} · {selectedAddress.addressLabel}
                </p>
                <p>
                  {selectedAddress.addressLine}, {selectedAddress.city} {selectedAddress.pincode}
                </p>
                <p className="text-xs text-[#6B7280]">+91 {selectedAddress.recipientPhone}</p>
              </div>
            ) : (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                {authUser ? 'Add a delivery address to continue.' : 'Sign in and add a delivery address to continue.'}
              </p>
            )}
          </>
        ) : (
          <>
            <h2 className="flex items-center gap-1.5 font-bold text-[#1F2937]">
              <Store className="h-4 w-4 text-[#218838]" aria-hidden="true" /> Pickup from the shop
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">Collect your order from {cart.shop.name} when it is ready.</p>
          </>
        )}
        <label className="mt-4 block text-sm font-medium text-[#374151]">
          {delivery ? 'Delivery note (optional)' : 'Note for the shop (optional)'}
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={250}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2"
            placeholder={delivery ? 'e.g. Call on arrival' : 'e.g. Less spicy please'}
          />
        </label>
      </section>

      <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Payment">
        <h2 className="font-bold text-[#1F2937]">Payment</h2>
        <div className="mt-3 space-y-2" role="radiogroup" aria-label="Payment method">
          <div role="radio" aria-checked="true" className="flex items-center gap-3 rounded-xl border border-[#218838] bg-[#E8F5E9] p-3">
            <Banknote className="h-5 w-5 text-[#176B2C]" aria-hidden="true" />
            <span className="text-sm font-semibold">Cash on {delivery ? 'delivery' : 'pickup'}</span>
          </div>
          <div role="radio" aria-checked="false" aria-disabled="true" className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 opacity-60">
            <CreditCard className="h-5 w-5 text-[#6B7280]" aria-hidden="true" />
            <span className="text-sm font-semibold">Pay online (UPI, cards)</span>
            <span className="ml-auto rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-bold text-[#475569]">Coming soon</span>
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Bill details">
        <h2 className="font-bold text-[#1F2937]">Bill details</h2>
        <ul className="mt-2 divide-y divide-[#F1F5F9] text-sm">
          {cart.lines.map((line) => {
            const priced = quote?.lines[line.key];
            return (
              <li key={line.key} className="flex justify-between gap-3 py-2">
                <span className="min-w-0">
                  {line.name} × {line.quantity}
                  {line.detail && <span className="block text-xs text-[#6B7280]">{line.detail}</span>}
                  {priced?.problems.map((p) => (
                    <span key={p} className="block text-xs text-red-700">
                      {p}
                    </span>
                  ))}
                </span>
                <span className="shrink-0 tabular-nums">
                  {priced?.lineTotalPaise !== undefined ? formatINR(priced.lineTotalPaise) : loading ? <InlineSkeleton /> : '—'}
                </span>
              </li>
            );
          })}
        </ul>
        <QuoteSummary
          quote={quote}
          loading={loading}
          error={error}
          onRetry={retry}
          needsLocation={delivery && !location}
          onChooseLocation={onChooseLocation}
        />
        {quote?.storeChanged && (
          <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Your address is now served by <strong>{quote.storeChanged.name}</strong>.
            <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => setShop(verticalId, quote.storeChanged!)}>
              Use {quote.storeChanged.name}
            </Button>
          </div>
        )}
      </section>

      {submitError && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {submitError}
        </p>
      )}
      <Button variant="primary" fullWidth className="mt-4" isLoading={submitting} disabled={!ready || submitting} onClick={() => void placeOrder()}>
        {quote ? `Place order · ${formatINR(quote.totalPaise)}` : 'Place order'}
      </Button>
    </main>
  );
};
