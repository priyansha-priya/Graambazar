import React, { useEffect, useState } from 'react';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';

// The bar rises in once per page load; switching tabs or pages later shows it at once.
let cartBarHasShown = false;

/**
 * Sticky bottom bar on a home tab once its cart has items: the count and the shop, then View cart.
 * No total here: totals come only from the server quote on the cart page.
 */
export const CartBar: React.FC<{ verticalId: string; onOpenCart: () => void }> = ({ verticalId, onOpenCart }) => {
  const { getCart, itemCount } = useCart();
  const count = itemCount(verticalId);
  const cart = getCart(verticalId);
  const visible = Boolean(cart) && count > 0;
  const [animateIn, setAnimateIn] = useState(() => !cartBarHasShown);
  useEffect(() => {
    if (visible) cartBarHasShown = true;
  }, [visible]);
  if (!cart || count <= 0) return null;

  return (
    // Phones: above the customer tab bar (64 px + safe area). Wider: at the bottom edge.
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 px-3 pb-3 pt-3 md:bottom-0 md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onOpenCart}
        onAnimationEnd={() => setAnimateIn(false)}
        className={`${animateIn ? 'cart-bar-in ' : ''}pointer-events-auto mx-auto flex min-h-14 w-full max-w-lg items-center gap-3 rounded-2xl bg-brand px-4 py-2.5 text-left text-on-brand shadow-lg transition-[scale,background-color] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-brand-hover active:scale-[0.98] cursor-pointer`}
      >
        <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">
            {count} {count === 1 ? 'item' : 'items'}
          </span>
          <span className="block truncate text-xs text-on-brand/85">{cart.shop.name}</span>
        </span>
        <span className="flex shrink-0 items-center gap-0.5 text-sm font-bold">
          View cart <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
};
