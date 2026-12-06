import React from 'react';
import { AlertCircle, ArrowLeft, Bike, ChevronRight, MapPin, Minus, Plus, ShoppingBag, Store, Trash2 } from 'lucide-react';
import { BillSkeleton, InlineSkeleton } from '../../components/feedback/Skeletons';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { formatINR, formatPrice } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { cartItemCount, type CartQuote, type VerticalCart } from './cartTypes';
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
      <div className="mx-auto max-w-xl py-10 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft">
          <ShoppingBag className="h-8 w-8 text-brand-ink" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-1 text-sm text-ink-muted">Add items from a shop in this section to see them here.</p>
        <Button variant="primary" className="mt-5" onClick={onBackToShopping}>
          Continue shopping
        </Button>
        <OtherCarts carts={otherCarts} onOpen={onSwitchVertical} />
      </div>
    );
  }

  const isQuick = cart.vertical.kind === 'QUICK';
  const needsLocation = isQuick || cart.fulfilmentMode === 'DELIVERY';
  const blocked = Boolean(quote?.storeChanged);
  const canCheckout = Boolean(quote?.canPlaceOrder && !loading && !error && !blocked);
  const count = cartItemCount(cart);

  return (
    <div className="mx-auto max-w-4xl text-left">
      <BackLink onClick={onBackToShopping}>Continue shopping</BackLink>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink">Your cart</h1>
          <p className="mt-0.5 flex items-start gap-1.5 text-sm text-ink-muted">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {cart.shop.name} · {count} {count === 1 ? 'item' : 'items'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => clearCart(verticalId)}
          className="-mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-error-ink cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-error-soft"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear cart
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
        <section className="min-w-0 rounded-2xl border border-line bg-card px-4 shadow-xs" aria-label="Cart items">
          <ul className="divide-y divide-line">
            {cart.lines.map((line) => {
              const priced = quote?.lines[line.key];
              const atMax = line.rules.max !== undefined && line.quantity >= line.rules.max - 1e-9;
              const hasProblem = Boolean(priced?.problems.length);
              return (
                <li key={line.key} className="flex items-start gap-3 py-4">
                  <div className="min-w-0 flex-1 break-words">
                    <p className="font-semibold leading-snug text-ink">{line.name}</p>
                    {line.detail && <p className="mt-0.5 text-xs text-ink-muted">{line.detail}</p>}
                    {priced?.unitPricePaise !== undefined && (
                      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">{formatPrice(priced.unitPricePaise)} each</p>
                    )}
                    {priced?.problems.map((problem) => (
                      <p key={problem} className="mt-1.5 flex items-start gap-1 text-xs font-semibold text-error-ink">
                        <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {problem}
                      </p>
                    ))}
                    {line.rules.max !== undefined && (
                      <p className="mt-1 text-xs text-ink-muted">Max {line.rules.max} per order</p>
                    )}
                    <button
                      type="button"
                      onClick={() => removeLine(verticalId, line.key)}
                      aria-label={`Remove ${line.name}`}
                      className={`-ml-2 mt-0.5 flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-semibold cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-surface-muted ${
                        hasProblem ? 'text-error-ink' : 'text-ink-muted'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                    </button>
                  </div>
                  <div className="flex w-32 shrink-0 flex-col items-end gap-2">
                    <div className="flex h-11 w-full items-center rounded-xl bg-brand text-on-brand">
                      <button
                        type="button"
                        aria-label={`Decrease ${line.name}`}
                        onClick={() => setQuantity(verticalId, line.key, line.quantity - line.rules.step)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer transition-[scale] duration-[var(--tz-dur-fast)] active:scale-90"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="flex-1 text-center text-sm font-bold tabular-nums" aria-live="polite">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${line.name}`}
                        disabled={atMax}
                        onClick={() => setQuantity(verticalId, line.key, line.quantity + line.rules.step)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer transition-[scale] duration-[var(--tz-dur-fast)] enabled:active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-ink tabular-nums">
                      {priced?.lineTotalPaise !== undefined ? formatPrice(priced.lineTotalPaise) : loading ? <InlineSkeleton /> : ''}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-xs sm:p-5 lg:sticky lg:top-20" aria-label="Order summary">
          {!isQuick && quote && (quote.offersDelivery || quote.offersPickup) && (
            <FulfilmentChooser cart={cart} offersDelivery={quote.offersDelivery} offersPickup={quote.offersPickup} onChange={(mode) => setFulfilmentMode(verticalId, mode)} />
          )}
          {!isQuick && !quote && !loading && cart.fulfilmentMode === 'DELIVERY' && !location && (
            <button
              type="button"
              onClick={() => setFulfilmentMode(verticalId, 'PICKUP')}
              className="mb-3 flex min-h-11 items-center text-sm font-semibold text-brand-ink underline underline-offset-2 cursor-pointer"
            >
              Or pick it up from the shop
            </button>
          )}
          <h2 className="text-lg font-bold text-ink">Bill details</h2>
          <QuoteSummary
            quote={quote}
            loading={loading}
            error={error}
            onRetry={retry}
            needsLocation={needsLocation && !location}
            onChooseLocation={onChooseLocation}
          />
          {quote?.storeChanged && (
            <StoreChangedNotice name={quote.storeChanged.name} onUse={() => setShop(verticalId, quote.storeChanged!)} />
          )}
          {/* Phones use the bar at the bottom of the screen instead. */}
          <div className="mt-4 hidden lg:block">
            <Button variant="primary" className="w-full" disabled={!canCheckout} onClick={onProceedToCheckout}>
              Continue to checkout
            </Button>
          </div>
        </aside>
      </div>
      <OtherCarts carts={otherCarts} onOpen={onSwitchVertical} />

      <PayBar quote={quote} loading={loading} className="lg:hidden">
        <Button variant="primary" className="min-w-0 flex-1" disabled={!canCheckout} onClick={onProceedToCheckout}>
          Checkout
        </Button>
      </PayBar>
    </div>
  );
};

/** "← Continue shopping" / "← Back to cart": a 44 px text link above the page title. */
export const BackLink: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-brand-ink cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-brand-soft"
  >
    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {children}
  </button>
);

/**
 * The total to pay (from the server quote) and the page's main action, kept at the bottom of the
 * screen while the page scrolls.
 */
export const PayBar: React.FC<{
  quote: CartQuote | null;
  loading: boolean;
  /** From 640 px: a rounded card inside the page column instead of a full-width bar. */
  cardFromSm?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ quote, loading, cardFromSm = false, className = '', children }) => (
  <div
    // Negative margins cancel the app <main>'s side and bottom padding, so the bar spans the
    // screen and ends at the page bottom.
    className={`sticky bottom-0 z-20 -mx-4 -mb-28 mt-6 flex ${
      cardFromSm ? 'sm:mx-0 sm:mb-4 sm:rounded-2xl sm:border' : 'sm:-mx-6'
    } items-center gap-4 border-t border-line bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] ${className}`}
  >
    <div className="min-w-0 shrink-0" aria-live="polite">
      <p className="text-xs font-semibold text-ink-muted">To pay</p>
      <p className={`text-lg font-bold leading-tight text-ink tabular-nums transition-opacity ${loading ? 'opacity-50' : ''}`}>
        {quote ? formatINR(quote.totalPaise) : loading ? <InlineSkeleton /> : '—'}
      </p>
    </div>
    {children}
  </div>
);

export const StoreChangedNotice: React.FC<{ name: string; onUse: () => void }> = ({ name, onUse }) => (
  <div role="alert" className="mt-3 rounded-xl border border-warning-line bg-warning-soft p-3 text-sm text-warning-ink">
    Your address is now served by <strong>{name}</strong>. Prices and stock above are from that store.
    <Button variant="outline" size="sm" className="mt-2 w-full" onClick={onUse}>
      Use {name}
    </Button>
  </div>
);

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
        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors duration-[var(--tz-dur-fast)] disabled:cursor-not-allowed disabled:opacity-40 ${
          cart.fulfilmentMode === mode ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line text-ink hover:border-brand/50'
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
  quote: CartQuote | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  needsLocation: boolean;
  onChooseLocation: () => void;
}> = ({ quote, loading, error, onRetry, needsLocation, onChooseLocation }) => {
  if (needsLocation) {
    return (
      <div className="mt-3">
        <p className="text-sm text-warning-ink">Choose a delivery location to check availability and fees.</p>
        <Button variant="outline" className="mt-3 w-full" leftIcon={<MapPin className="h-4 w-4" />} onClick={onChooseLocation}>
          Choose location
        </Button>
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="mt-3 flex flex-wrap items-center gap-x-2 rounded-xl bg-error-soft p-3 text-sm text-error-ink">
        {error}
        <button type="button" className="min-h-11 font-semibold underline underline-offset-2 cursor-pointer" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }
  if (!quote) return <BillSkeleton />;
  // Display only: how far the items are towards the server's free-delivery amount.
  const remaining = quote.freeDeliveryRemainingPaise;
  const progress = remaining > 0 ? quote.itemSubtotalPaise / (quote.itemSubtotalPaise + remaining) : 0;
  return (
    <div className={`transition-opacity duration-[var(--tz-dur-base)] ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      {quote.cartProblems.map((problem) => (
        <p key={problem} role="alert" className="mt-3 flex items-start gap-1.5 rounded-xl bg-error-soft p-3 text-sm font-medium text-error-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {problem}
        </p>
      ))}
      <dl className="mt-3 space-y-2 text-sm text-ink">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Items</dt>
          <dd className="tabular-nums">{formatINR(quote.itemSubtotalPaise)}</dd>
        </div>
        {quote.fees.map((fee) => (
          <div key={fee.label} className="flex justify-between gap-3">
            <dt className="text-ink-muted">{fee.label}</dt>
            <dd className={`tabular-nums ${fee.amountPaise === 0 ? 'font-semibold text-success-ink' : ''}`}>
              {fee.amountPaise === 0 ? 'Free' : formatINR(fee.amountPaise)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t border-dashed border-line pt-2.5 text-base font-bold">
          <dt>To pay</dt>
          <dd className="tabular-nums">{formatINR(quote.totalPaise)}</dd>
        </div>
      </dl>
      {(remaining > 0 || quote.nudges.length > 0) && (
        <div className="mt-3 space-y-2 rounded-xl bg-brand-soft p-3 text-sm font-medium text-brand-ink">
          {remaining > 0 && (
            <div
              role="progressbar"
              aria-label="Towards free delivery"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              className="h-1.5 overflow-hidden rounded-full bg-card"
            >
              <div
                className="h-full origin-left rounded-full bg-brand transition-[scale] duration-[var(--tz-dur-sheet)] ease-[var(--tz-ease-out)]"
                style={{ scale: `${progress} 1` }}
              />
            </div>
          )}
          {quote.nudges.map((nudge) => (
            <p key={nudge}>{nudge}</p>
          ))}
        </div>
      )}
    </div>
  );
};

/** Other verticals' carts, each kept separately. */
const OtherCarts: React.FC<{ carts: VerticalCart[]; onOpen: (verticalId: string) => void }> = ({ carts, onOpen }) =>
  carts.length ? (
    <section className="mx-auto mt-6 max-w-xl text-left" aria-label="Your other carts">
      <h2 className="text-sm font-bold text-ink-muted">Your other carts</h2>
      <ul className="mt-2 space-y-2">
        {carts.map((c) => (
          <li key={c.vertical.id}>
            <button
              type="button"
              onClick={() => onOpen(c.vertical.id)}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-card p-3 text-left cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:border-brand/50"
            >
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{c.vertical.name}</span>
                <span className="block truncate text-xs text-ink-muted">{c.shop.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-0.5 text-sm font-bold text-brand-ink">
                {cartItemCount(c)} {cartItemCount(c) === 1 ? 'item' : 'items'}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
