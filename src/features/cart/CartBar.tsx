import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';

/** Floating bar for the active tab's cart only (each vertical keeps its own cart). */
export const CartBar: React.FC<{ verticalId: string; onOpenCart: () => void }> = ({ verticalId, onOpenCart }) => {
  const { getCart, itemCount } = useCart();
  const cart = getCart(verticalId);
  if (!cart) return null;
  const count = itemCount(verticalId);
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-[#1F2937] p-3 text-white shadow-2xl animate-slide-up sm:p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#218838] font-bold tabular-nums">{count}</div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-300">
            {cart.vertical.name} · {cart.shop.name}
          </p>
          <p className="text-sm font-bold">Bill is worked out in your cart</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenCart}
        className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#218838] px-4 text-sm font-bold hover:bg-[#1b6f2e] cursor-pointer"
      >
        <ShoppingBag className="h-4 w-4" aria-hidden="true" /> View cart
      </button>
    </div>
  );
};
