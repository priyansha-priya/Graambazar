import React, { useRef, useState } from 'react';
import { AlertCircle, Banknote, Check, CreditCard, MapPin, Store } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { formatINR } from '../../utils/currency';
import { AddressSkeleton, InlineSkeleton } from '../../components/feedback/Skeletons';
import { placeCartOrder } from '../cart/cartApi';
import { useCartQuote } from '../cart/useCartQuote';
import { PayBar, QuoteSummary, StoreChangedNotice } from '../cart/CartView';
import { BackLink } from '../../components/ui/BackLink';

export interface CheckoutViewProps {
  /** The vertical (home tab) whose cart is checked out. */
  verticalId: string;
  onBackToCart: () => void;
  onOrderSuccess: (orderNumber: string) => void;
  onChooseLocation: () => void;
  onRequireAuth: (verifyPhone?: boolean) => void;
}

const CARD = 'mt-4 rounded-2xl border border-line bg-card p-4 shadow-xs sm:p-5';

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
  const { authUser, dbProfile, authLoading, needsPhoneVerification } = useAuth();
  const cart = getCart(verticalId);
  const { quote, loading, error, retry } = useCartQuote(cart, location);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [note, setNote] = useState('');
  const inFlight = useRef(false);

  if (!cart) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-xl font-bold text-ink">Your cart is empty</h1>
        <Button variant="primary" className="mt-4" onClick={onBackToCart}>
          Back to cart
        </Button>
      </div>
    );
  }

  const delivery = cart.vertical.kind === 'QUICK' || cart.fulfilmentMode === 'DELIVERY';
  // Only the address the customer chose: with just a pincode selected, checkout asks for one
  // (never a default address from another pincode than the cart was priced for).
  const selectedAddress = savedAddresses.find((a) => a.id === location?.savedAddressId);
  // Pickup orders use the account's mobile number (delivery ones the address's). While phone OTP
  // is off an account may not have one yet.
  const needsPickupPhone = !delivery && Boolean(authUser) && dbProfile !== null && !dbProfile.phone;
  const ready =
    Boolean(authUser) &&
    !authLoading &&
    !needsPhoneVerification &&
    !needsPickupPhone &&
    (!delivery || Boolean(selectedAddress)) &&
    Boolean(quote?.canPlaceOrder) &&
    !quote?.storeChanged &&
    !loading &&
    !error;

  const placeOrder = async () => {
    if (!authUser) return onRequireAuth();
    if (needsPhoneVerification || needsPickupPhone) return onRequireAuth(true);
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

  const prompt = (text: string, action: string, onClick: () => void) => (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-line bg-warning-soft p-4 text-sm text-warning-ink">
      <span className="min-w-0 flex-1">{text}</span>
      <Button variant="outline" size="sm" onClick={onClick}>
        {action}
      </Button>
    </div>
  );

  return (
    // Phones and tablets: one column. From 1024 px: details on the left, the bill and Place order
    // kept in view on the right (like the cart).
    <div className="mx-auto max-w-2xl text-left lg:max-w-4xl">
      <BackLink onClick={onBackToCart}>Back to cart</BackLink>
      <h1 className="mt-2 text-2xl font-bold text-ink">Checkout</h1>
      <p className="mt-0.5 break-words text-sm text-ink-muted">
        {cart.vertical.name} order from <strong className="font-semibold text-ink">{cart.shop.name}</strong>
      </p>

      {!authUser && !authLoading && prompt('Sign in to place your order. Your cart will be kept.', 'Sign in', () => onRequireAuth())}
      {authUser && needsPhoneVerification && prompt('Verify your mobile number to place this order.', 'Verify phone', () => onRequireAuth(true))}
      {authUser &&
        !needsPhoneVerification &&
        needsPickupPhone &&
        prompt('Add your mobile number so the shop can reach you about this pickup.', 'Add mobile number', () => onRequireAuth(true))}

      <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-4">
        {/* Below 1024 px the wrappers add no box, so the Place order bar sticks to the whole page. */}
        <div className="contents lg:block lg:min-w-0">
          <section className={CARD} aria-labelledby="checkout-where">
            {delivery ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h2 id="checkout-where" className="font-bold text-ink">
                    Delivery address
                  </h2>
                  {selectedAddress && (
                    <Button variant="ghost" size="sm" leftIcon={<MapPin className="h-4 w-4" />} onClick={onChooseLocation}>
                      Change
                    </Button>
                  )}
                </div>
                {addressesLoading ? (
                  <AddressSkeleton />
                ) : addressError ? (
                  <p role="alert" className="mt-3 text-sm text-error-ink">
                    {addressError}
                  </p>
                ) : selectedAddress ? (
                  <div className="mt-3 flex gap-3 rounded-xl border border-brand bg-brand-soft p-3 text-sm text-ink">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
                    <div className="min-w-0 break-words">
                      <p className="font-semibold">
                        {selectedAddress.addressLabel} · {selectedAddress.recipientName}
                      </p>
                      <p className="mt-0.5">
                        {selectedAddress.addressLine}, {selectedAddress.city} {selectedAddress.pincode}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">+91 {selectedAddress.recipientPhone}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3 rounded-xl border border-warning-line bg-warning-soft p-3 text-sm text-warning-ink">
                    <p>
                      {!authUser
                        ? 'Sign in to choose a delivery address.'
                        : savedAddresses.length
                        ? 'Choose the address to deliver this order to.'
                        : 'Add the address to deliver this order to.'}
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<MapPin className="h-4 w-4" />}
                      onClick={authUser ? onChooseLocation : () => onRequireAuth()}
                    >
                      {!authUser ? 'Sign in' : savedAddresses.length ? 'Choose address' : 'Add address'}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 id="checkout-where" className="flex items-center gap-1.5 font-bold text-ink">
                  <Store className="h-4 w-4 text-brand-ink" aria-hidden="true" /> Pickup from the shop
                </h2>
                <p className="mt-1 break-words text-sm text-ink-muted">Collect your order from {cart.shop.name} when it is ready.</p>
              </>
            )}
            <label htmlFor="checkout-note" className="mt-4 block text-sm font-semibold text-ink">
              {delivery ? 'Delivery note' : 'Note for the shop'} <span className="font-normal text-ink-subtle">(optional)</span>
            </label>
            <input
              id="checkout-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={250}
              className="mt-1.5 h-11 w-full min-w-0 rounded-xl border border-line bg-page px-3 text-sm text-ink placeholder-ink-subtle focus:border-brand focus:outline-none"
              placeholder={delivery ? 'e.g. Call on arrival' : 'e.g. Less spicy please'}
            />
          </section>

          <section className={CARD} aria-labelledby="checkout-payment">
            <h2 id="checkout-payment" className="font-bold text-ink">
              Payment
            </h2>
            <div className="mt-3 space-y-2" role="radiogroup" aria-labelledby="checkout-payment">
              <div role="radio" aria-checked="true" className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-brand bg-brand-soft px-3">
                <Banknote className="h-5 w-5 shrink-0 text-brand-ink" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">Cash on {delivery ? 'delivery' : 'pickup'}</span>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div
                role="radio"
                aria-checked="false"
                aria-disabled="true"
                className="flex min-h-14 items-center gap-3 rounded-xl border border-line px-3 text-ink-muted"
              >
                <CreditCard className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-semibold">Pay online (UPI, cards)</span>
                <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold">Coming soon</span>
              </div>
            </div>
          </section>
        </div>

        <div className="contents lg:block lg:min-w-0 lg:sticky lg:top-20">
          <section className={CARD} aria-labelledby="checkout-bill">
            <h2 id="checkout-bill" className="font-bold text-ink">
              Bill details
            </h2>
            <ul className="mt-2 divide-y divide-line text-sm text-ink">
              {cart.lines.map((line) => {
                const priced = quote?.lines[line.key];
                return (
                  <li key={line.key} className="flex justify-between gap-3 py-2.5">
                    <span className="min-w-0 break-words">
                      {line.name} <span className="text-ink-muted tabular-nums">× {line.quantity}</span>
                      {line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}
                      {priced?.problems.map((p) => (
                        <span key={p} className="mt-1 flex items-start gap-1 text-xs font-semibold text-error-ink">
                          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
              <StoreChangedNotice name={quote.storeChanged.name} onUse={() => setShop(verticalId, quote.storeChanged!)} />
            )}
          </section>

          {submitError && (
            <p role="alert" className="mt-4 flex items-start gap-1.5 rounded-xl bg-error-soft p-3 text-sm font-medium text-error-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {submitError}
            </p>
          )}
          {/* From 1024 px the column itself stays in view, so the bar sits in it as a plain card. */}
          <PayBar quote={quote} loading={loading} cardFromSm className="lg:static lg:mt-4 lg:shadow-xs">
            <Button variant="primary" className="min-w-0 flex-1" isLoading={submitting} disabled={!ready || submitting} onClick={() => void placeOrder()}>
              Place order
            </Button>
          </PayBar>
        </div>
      </div>
    </div>
  );
};
