import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import {
  cartItemCount,
  cartLineKey,
  clampQuantity,
  type CartShop,
  type CartVertical,
  type FulfilmentMode,
  type NewCartLine,
  type VerticalCart,
} from '../features/cart/cartTypes';

/**
 * One cart per vertical, saved on this device. Every vertical uses the same functions; a cart
 * holds one shop, and adding from another shop of the same vertical asks to replace the cart.
 */
interface CartContextType {
  carts: Record<string, VerticalCart>;
  getCart: (verticalId: string) => VerticalCart | undefined;
  /** 'added', or 'confirm' when another shop's cart must be replaced first (a prompt is shown). */
  addToCart: (vertical: CartVertical, shop: CartShop, line: NewCartLine) => 'added' | 'confirm';
  setQuantity: (verticalId: string, key: string, quantity: number) => void;
  removeLine: (verticalId: string, key: string) => void;
  setFulfilmentMode: (verticalId: string, mode: FulfilmentMode) => void;
  /** Quick commerce: move the cart to the store that serves the address now. */
  setShop: (verticalId: string, shop: CartShop) => void;
  clearCart: (verticalId: string) => void;
  itemCount: (verticalId: string) => number;
  totalItemCount: number;
}

const STORAGE_KEY = 'grambazaar_carts_v2';
const LEGACY_KEYS = [
  'grambazaar_cart_seller',
  'grambazaar_cart_items',
  'grambazaar_quick_cart_items',
  'grambazaar_quick_cart_store',
];

function isCart(value: unknown): value is VerticalCart {
  const cart = value as VerticalCart;
  return Boolean(cart?.vertical?.id && cart.shop?.id && Array.isArray(cart.lines));
}

/** Saved carts, plus a one-time move of the previous quick cart into the QUICK cart. */
function loadCarts(): Record<string, VerticalCart> {
  const carts: Record<string, VerticalCart> = {};
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, unknown>;
    for (const [id, cart] of Object.entries(saved)) if (isCart(cart) && cart.lines.length) carts[id] = cart;

    const legacyItems = JSON.parse(localStorage.getItem('grambazaar_quick_cart_items') || '[]') as Array<{
      productId: string;
      name: string;
      packSize?: string;
      quantity: number;
      maxQtyPerOrder?: number;
      quantityRules?: { minQuantity: number; quantityStep: number; quantityPrecision: number };
    }>;
    const legacyStore = JSON.parse(localStorage.getItem('grambazaar_quick_cart_store') || 'null') as CartShop | null;
    if (!carts.QUICK && legacyStore?.id && legacyItems.length) {
      carts.QUICK = {
        vertical: { id: 'QUICK', name: 'Quick', kind: 'QUICK' },
        shop: { id: legacyStore.id, name: legacyStore.name },
        fulfilmentMode: 'DELIVERY',
        updatedAt: new Date().toISOString(),
        lines: legacyItems.map((item) => {
          const line = {
            productId: item.productId,
            optionItemIds: [],
            quantity: item.quantity,
            name: item.name,
            detail: item.packSize,
            rules: {
              min: item.quantityRules?.minQuantity ?? 1,
              step: item.quantityRules?.quantityStep ?? 1,
              precision: item.quantityRules?.quantityPrecision ?? 0,
              max: item.maxQtyPerOrder,
            },
          };
          return { ...line, key: cartLineKey(line) };
        }),
      };
    }
    for (const key of LEGACY_KEYS) localStorage.removeItem(key);
  } catch {
    // Storage blocked or corrupt: start with empty carts.
  }
  return carts;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [carts, setCarts] = useState<Record<string, VerticalCart>>(loadCarts);
  const [pending, setPending] = useState<{ vertical: CartVertical; shop: CartShop; line: NewCartLine } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(carts));
    } catch {
      // Keeping the cart in memory is enough when storage is unavailable.
    }
  }, [carts]);

  /** Applies a change to one cart; an emptied cart is removed. */
  const updateCart = useCallback((verticalId: string, change: (cart: VerticalCart) => VerticalCart | null) => {
    setCarts((current) => {
      const cart = current[verticalId];
      if (!cart) return current;
      const next = change(cart);
      const rest = { ...current };
      delete rest[verticalId];
      return next && next.lines.length ? { ...rest, [verticalId]: { ...next, updatedAt: new Date().toISOString() } } : rest;
    });
  }, []);

  const putLine = useCallback((vertical: CartVertical, shop: CartShop, line: NewCartLine, replace: boolean) => {
    const key = cartLineKey(line);
    setCarts((current) => {
      const existing = replace ? undefined : current[vertical.id];
      const lines = existing?.lines ?? [];
      const found = lines.find((l) => l.key === key);
      const nextLines = found
        ? lines.map((l) => (l.key === key ? { ...l, quantity: clampQuantity(l.quantity + line.quantity, l.rules) || l.quantity } : l))
        : [...lines, { ...line, key, quantity: clampQuantity(line.quantity, line.rules) || line.rules.min }];
      return {
        ...current,
        [vertical.id]: {
          vertical,
          shop,
          lines: nextLines,
          fulfilmentMode: existing?.fulfilmentMode ?? 'DELIVERY',
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const addToCart = useCallback<CartContextType['addToCart']>(
    (vertical, shop, line) => {
      const existing = carts[vertical.id];
      if (existing && existing.shop.id !== shop.id && existing.lines.length) {
        setPending({ vertical, shop, line });
        return 'confirm';
      }
      putLine(vertical, shop, line, false);
      return 'added';
    },
    [carts, putLine]
  );

  const value = useMemo<CartContextType>(
    () => ({
      carts,
      getCart: (verticalId) => carts[verticalId],
      addToCart,
      setQuantity: (verticalId, key, quantity) =>
        updateCart(verticalId, (cart) => ({
          ...cart,
          lines: cart.lines
            .map((l) => (l.key === key ? { ...l, quantity: clampQuantity(quantity, l.rules) } : l))
            .filter((l) => l.quantity > 0),
        })),
      removeLine: (verticalId, key) =>
        updateCart(verticalId, (cart) => ({ ...cart, lines: cart.lines.filter((l) => l.key !== key) })),
      setFulfilmentMode: (verticalId, mode) => updateCart(verticalId, (cart) => ({ ...cart, fulfilmentMode: mode })),
      setShop: (verticalId, shop) => updateCart(verticalId, (cart) => ({ ...cart, shop })),
      clearCart: (verticalId) => updateCart(verticalId, () => null),
      itemCount: (verticalId) => cartItemCount(carts[verticalId]),
      totalItemCount: Object.values(carts).reduce((sum, cart) => sum + cartItemCount(cart), 0),
    }),
    [carts, addToCart, updateCart]
  );

  const current = pending ? carts[pending.vertical.id] : undefined;
  return (
    <CartContext.Provider value={value}>
      {children}
      <Modal
        isOpen={Boolean(pending)}
        onClose={() => setPending(null)}
        title="Replace your cart?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPending(null)}>
              Keep current cart
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (pending) putLine(pending.vertical, pending.shop, pending.line, true);
                setPending(null);
              }}
            >
              Replace cart
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[#374151]">
          Your {pending?.vertical.name} cart has items from <strong>{current?.shop.name}</strong>. One order comes from
          one shop. Start a new {pending?.vertical.name} cart from <strong>{pending?.shop.name}</strong>?
        </p>
        <p className="mt-2 text-xs text-[#6B7280]">Carts of other sections are not affected.</p>
      </Modal>
    </CartContext.Provider>
  );
};

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
