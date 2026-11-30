import React from 'react';
import { ArrowLeft, Bike, Loader2, MapPin, Minus, Plus, ShoppingBag, Store, Trash2 } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { formatINR } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { cartItemCount, type VerticalCart } from './cartTypes';
import { useCartQuote } from './useCartQuote';

export interface CartViewProps {
  /** The vertical (home tab) whose cart is shown. */
  verticalId: string;
  onBackToShopping: () => void;
  onProceedToCheckout: () => void;
  onChooseLocation: () => void;
  /** Opens another vertical's cart (from the "other carts" list). */
  onSwitchVertical: (verticalId: string) => void;
}

/** The cart of one vertical, priced by the server. Works the same for every vertical. */
export const CartView: React.FC<CartViewProps> = ({
  verticalId,
  onBackToShopping,
  onProceedToCheckout,
  onChooseLocation,
  onSwitchVertical,
}) => {
  const { carts, getCart, setQuantity, removeLine, clearCart, setFulfilmentMode, setShop } = useCart();
  const { location } = useLocation();
  const cart = getCart(verticalId);
  const { quote, loading, error, retry } = useCartQuote(cart, location);
  const otherCarts = Object.values(carts).filter((c) => c.vertical.id !== verticalId);

  if (!cart) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#218838]" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-bold text-[#1F2937]">Your cart is empty</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Add items from a shop in this section to see them here.</p>
        <Button variant="primary" className="mt-4" onClick={onBackToShopping}>
          Continue shopping
        </Button>
        <OtherCarts carts={otherCarts} onOpen={onSwitchVertical} />
      </main>
    );
  }

  const isQuick = cart.vertical.kind === 'QUICK';
  const needsLocation = isQuick || cart.fulfilmentMode === 'DELIVERY';
  const blocked = Boolean(quote?.storeChanged);
  const canCheckout = Boolean(quote?.canPlaceOrder && !loading && !error && !blocked);

  return (
    <main className="mx-auto max-w-4xl px-4 py-5 pb-28 text-left">
      <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBackToShopping}>
        Continue shopping
      </Button>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <section className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Cart items">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">{cart.vertical.name} cart</p>
              <h1 className="flex items-center gap-1.5 truncate text-xl font-bold text-[#1F2937]">
                <Store className="h-5 w-5 shrink-0 text-[#218838]" aria-hidden="true" />
                {cart.shop.name}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => clearCart(verticalId)}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-red-700 cursor-pointer hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear
            </button>
          </div>

          <ul className="mt-3 divide-y divide-[#F1F5F9]">
            {cart.lines.map((line) => {
              const priced = quote?.lines[line.key];
              const atMax = line.rules.max !== undefined && line.quantity >= line.rules.max - 1e-9;
              return (
                <li key={line.key} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="min-w-0 break-words">
                    <p className="font-semibold text-[#1F2937]">{line.name}</p>
                    {line.detail && <p className="text-xs text-[#6B7280]">{line.detail}</p>}
                    <p className="mt-0.5 text-sm text-[#374151]">
                      {priced?.lineTotalPaise !== undefined ? formatINR(priced.lineTotalPaise) : loading ? '…' : ''}
                    </p>
                    {priced?.problems.map((problem) => (
                      <p key={problem} className="mt-1 text-xs font-medium text-red-700">
                        {problem}
                      </p>
                    ))}
                    {line.rules.max !== undefined && <p className="text-[11px] text-[#6B7280]">Max {line.rules.max} per order</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <div className="flex items-center rounded-lg border border-[#218838] text-[#176B2C]">
                      <button
                        type="button"
                        aria-label={`Decrease ${line.name}`}
                        onClick={() => setQuantity(verticalId, line.key, line.quantity - line.rules.step)}
                        className="flex h-9 w-9 items-center justify-center cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${line.name}`}
                        disabled={atMax}
                        onClick={() => setQuantity(verticalId, line.key, line.quantity + line.rules.step)}
                        className="flex h-9 w-9 items-center justify-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(verticalId, line.key)}
                      className="text-xs text-[#6B7280] underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="h-fit min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5" aria-label="Order summary">
          {!isQuick && quote && (quote.offersDelivery || quote.offersPickup) && (
            <FulfilmentChooser cart={cart} offersDelivery={quote.offersDelivery} offersPickup={quote.offersPickup} onChange={(mode) => setFulfilmentMode(verticalId, mode)} />
          )}
          {!isQuick && !quote && !loading && cart.fulfilmentMode === 'DELIVERY' && !location && (
            <button type="button" onClick={() => setFulfilmentMode(verticalId, 'PICKUP')} className="mb-3 text-xs text-[#176B2C] underline cursor-pointer">
              Or pick it up from the shop
            </button>
          )}
          <h2 className="text-lg font-bold text-[#1F2937]">Bill details</h2>
          <QuoteSummary
            quote={quote}
            loading={loading}
            error={error}
            onRetry={retry}
            needsLocation={needsLocation && !location}
            onChooseLocation={onChooseLocation}
          />
          {quote?.storeChanged && (
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Your address is now served by <strong>{quote.storeChanged.name}</strong>. Prices and stock above are from that store.
              <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => setShop(verticalId, quote.storeChanged!)}>
                Use {quote.storeChanged.name}
              </Button>
            </div>
          )}
          <Button variant="primary" className="mt-4 w-full" disabled={!canCheckout} onClick={onProceedToCheckout}>
            Continue to checkout
          </Button>
        </aside>
      </div>
      <OtherCarts carts={otherCarts} onOpen={onSwitchVertical} />
    </main>
  );
};

/** Delivery / pickup choice for shops that offer both. */
export const FulfilmentChooser: React.FC<{
  cart: VerticalCart;
  offersDelivery: boolean;
  offersPickup: boolean;
  onChange: (mode: 'DELIVERY' | 'PICKUP') => void;
}> = ({ cart, offersDelivery, offersPickup, onChange }) => (
  <div className="mb-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Delivery or pickup">
    {([
      ['DELIVERY', 'Delivery', Bike, offersDelivery],
      ['PICKUP', 'Pickup', Store, offersPickup],
    ] as const).map(([mode, label, Icon, offered]) => (
      <button
        key={mode}
        type="button"
        role="radio"
        aria-checked={cart.fulfilmentMode === mode}
        disabled={!offered}
        onClick={() => onChange(mode)}
        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
          cart.fulfilmentMode === mode ? 'border-[#218838] bg-[#E8F5E9] text-[#176B2C]' : 'border-[#E5E7EB] text-[#374151]'
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" /> {label}
        {!offered && <span className="sr-only"> (not offered)</span>}
      </button>
    ))}
  </div>
);

/** Server-priced bill: items, fees, total, nudges and cart-level problems. */
export const QuoteSummary: React.FC<{
  quote: ReturnType<typeof useCartQuote>['quote'];
  loading: boolean;
  error: string;
  onRetry: () => void;
  needsLocation: boolean;
  onChooseLocation: () => void;
}> = ({ quote, loading, error, onRetry, needsLocation, onChooseLocation }) => {
  if (needsLocation) {
    return (
      <div className="mt-3">
        <p className="text-sm text-amber-800">Choose a delivery location to check availability and fees.</p>
        <Button variant="outline" className="mt-3 w-full" leftIcon={<MapPin className="h-4 w-4" />} onClick={onChooseLocation}>
          Choose location
        </Button>
      </div>
    );
  }
  if (error) {
    return (
      <p role="alert" className="mt-3 text-sm text-red-700">
        {error}
        <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={onRetry}>
          Retry
        </button>
      </p>
    );
  }
  if (!quote) {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm text-[#6B7280]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Checking prices, stock and fees…
      </p>
    );
  }
  return (
    <div className={loading ? 'opacity-60 transition-opacity' : ''} aria-busy={loading}>
      {quote.cartProblems.map((problem) => (
        <p key={problem} role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {problem}
        </p>
      ))}
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt>Items</dt>
          <dd className="tabular-nums">{formatINR(quote.itemSubtotalPaise)}</dd>
        </div>
        {quote.fees.map((fee) => (
          <div key={fee.label} className="flex justify-between">
            <dt>{fee.label}</dt>
            <dd className="tabular-nums">{fee.amountPaise === 0 ? 'Free' : formatINR(fee.amountPaise)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-bold">
          <dt>To pay</dt>
          <dd className="tabular-nums">{formatINR(quote.totalPaise)}</dd>
        </div>
      </dl>
      {quote.nudges.map((nudge) => (
        <p key={nudge} className="mt-2 rounded-lg bg-[#E8F5E9] p-2.5 text-sm font-medium text-[#176B2C]">
          {nudge}
        </p>
      ))}
    </div>
  );
};

/** Other verticals' carts, each kept separately. */
const OtherCarts: React.FC<{ carts: VerticalCart[]; onOpen: (verticalId: string) => void }> = ({ carts, onOpen }) =>
  carts.length ? (
    <section className="mx-auto mt-6 max-w-xl text-left" aria-label="Your other carts">
      <h2 className="text-sm font-bold text-[#6B7280]">Your other carts</h2>
      <ul className="mt-2 space-y-2">
        {carts.map((c) => (
          <li key={c.vertical.id}>
            <button
              type="button"
              onClick={() => onOpen(c.vertical.id)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3 text-left cursor-pointer hover:border-[#218838]/50"
            >
              <span className="min-w-0">
                <span className="block font-semibold text-[#1F2937]">{c.vertical.name}</span>
                <span className="block truncate text-xs text-[#6B7280]">{c.shop.name}</span>
              </span>
              <span className="shrink-0 text-sm font-bold text-[#176B2C]">
                {cartItemCount(c)} {cartItemCount(c) === 1 ? 'item' : 'items'} →
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
