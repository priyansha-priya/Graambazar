import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Seller } from '../types/merchant';
import { QuickCartItem, QuickItem, QuickStore } from '../types/quick';

export interface CartLineItem {
  id: string; // unique cart item id
  productId: string;
  productName: string;
  sellerId: string;
  sellerName: string;
  catalogueType: 'FOOD' | 'GROCERY';
  unitLabel: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  customerNote?: string;
}

interface CartContextType {
  seller: Seller | null;
  items: CartLineItem[];
  quickItems: QuickCartItem[];
  quickStore: QuickStore | null;
  addQuickItem: (item: QuickItem, quantity: number, store: QuickStore) => { success: boolean; error?: string };
  updateQuickQuantity: (productId: string, quantity: number) => void;
  removeQuickItem: (productId: string) => void;
  fulfilmentMode: 'DELIVERY' | 'PICKUP';
  setFulfilmentMode: (mode: 'DELIVERY' | 'PICKUP') => void;
  addItem: (item: Omit<CartLineItem, 'id'>, seller: Seller) => { success: boolean; conflictSeller?: Seller };
  forceAddItem: (item: Omit<CartLineItem, 'id'>, seller: Seller) => void;
  updateQuantity: (cartItemId: string, newQty: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  itemSubtotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  totalPaise: number;
  isMinimumOrderMet: boolean;
  minOrderShortfallPaise: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [seller, setSeller] = useState<Seller | null>(() => {
    const saved = localStorage.getItem('grambazaar_cart_seller');
    return saved ? JSON.parse(saved) : null;
  });

  const [items, setItems] = useState<CartLineItem[]>(() => {
    const saved = localStorage.getItem('grambazaar_cart_items');
    return saved ? JSON.parse(saved) : [];
  });
  const [quickItems, setQuickItems] = useState<QuickCartItem[]>(() => {
    const saved = localStorage.getItem('grambazaar_quick_cart_items');
    return saved ? JSON.parse(saved) : [];
  });
  const [quickStore, setQuickStore] = useState<QuickStore | null>(() => {
    const saved = localStorage.getItem('grambazaar_quick_cart_store');
    return saved ? JSON.parse(saved) : null;
  });

  const [fulfilmentMode, setFulfilmentMode] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');

  useEffect(() => {
    if (seller) {
      localStorage.setItem('grambazaar_cart_seller', JSON.stringify(seller));
    } else {
      localStorage.removeItem('grambazaar_cart_seller');
    }
  }, [seller]);

  useEffect(() => {
    localStorage.setItem('grambazaar_cart_items', JSON.stringify(items));
    if (items.length === 0) {
      setSeller(null);
    }
  }, [items]);

  useEffect(() => {
    localStorage.setItem('grambazaar_quick_cart_items', JSON.stringify(quickItems));
    if (quickItems.length === 0) setQuickStore(null);
  }, [quickItems]);

  useEffect(() => {
    if (quickStore) localStorage.setItem('grambazaar_quick_cart_store', JSON.stringify(quickStore));
    else localStorage.removeItem('grambazaar_quick_cart_store');
  }, [quickStore]);

  const addQuickItem = (item: QuickItem, quantity: number, store: QuickStore) => {
    if (!item.inStock || quantity <= 0 || (item.maxQtyPerOrder && quantity > item.maxQtyPerOrder)) {
      return { success: false, error: 'This quantity is not currently available.' };
    }
    if (quickStore && quickStore.id !== store.id && quickItems.length) {
      return { success: false, error: `Your cart contains items from ${quickStore.name}. Clear it before switching stores.` };
    }
    const existing = quickItems.find((line) => line.productId === item.productId);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (item.maxQtyPerOrder && nextQuantity > item.maxQtyPerOrder) {
      return { success: false, error: `Maximum ${item.maxQtyPerOrder} allowed for this item.` };
    }
    setQuickStore(store);
    setQuickItems((current) => existing
      ? current.map((line) => line.productId === item.productId ? { ...line, quantity: nextQuantity } : line)
      : [...current, { catalogItemId: item.id, productId: item.productId, name: item.name, packSize: item.packSize, quantity, quantityRules: item.quantityRules, maxQtyPerOrder: item.maxQtyPerOrder }]);
    return { success: true };
  };

  const updateQuickQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) { setQuickItems((current) => current.filter((line) => line.productId !== productId)); return; }
    setQuickItems((current) => current.map((line) => line.productId === productId
      ? { ...line, quantity: line.maxQtyPerOrder ? Math.min(quantity, line.maxQtyPerOrder) : quantity }
      : line));
  };

  const removeQuickItem = (productId: string) => setQuickItems((current) => current.filter((line) => line.productId !== productId));

  // Single-seller cart guard
  const addItem = (item: Omit<CartLineItem, 'id'>, itemSeller: Seller) => {
    if (seller && seller.id !== itemSeller.id && items.length > 0) {
      return { success: false, conflictSeller: seller };
    }

    if (!seller) {
      setSeller(itemSeller);
    }

    const newItem: CartLineItem = {
      ...item,
      id: `${item.productId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };

    setItems((prev) => [...prev, newItem]);
    return { success: true };
  };

  const forceAddItem = (item: Omit<CartLineItem, 'id'>, itemSeller: Seller) => {
    setSeller(itemSeller);
    const newItem: CartLineItem = {
      ...item,
      id: `${item.productId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };
    setItems([newItem]);
  };

  const updateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeItem(cartItemId);
      return;
    }

    setItems((prev) =>
      prev.map((i) => {
        if (i.id === cartItemId) {
          const unitPrice = i.unitPricePaise;
          return {
            ...i,
            quantity: newQty,
            lineTotalPaise: Math.round(unitPrice * newQty),
          };
        }
        return i;
      })
    );
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== cartItemId));
  };

  const clearCart = () => {
    setItems([]);
    setSeller(null);
    setQuickItems([]);
    setQuickStore(null);
  };

  // Financial calculations in integer paise
  const itemSubtotalPaise = items.reduce((acc, curr) => acc + curr.lineTotalPaise, 0);

  // Fees are server-calculated by the checkout quote; this legacy cart has no quote integration yet.
  const deliveryFeePaise = 0;
  const packagingFeePaise = 0;
  const platformFeePaise = 0; // ₹0 during pilot launch

  const totalPaise = itemSubtotalPaise + deliveryFeePaise + packagingFeePaise + platformFeePaise;

  const minimumOrderPaise = seller ? seller.minimumOrderPaise : 0;
  const isMinimumOrderMet = itemSubtotalPaise >= minimumOrderPaise;
  const minOrderShortfallPaise = Math.max(0, minimumOrderPaise - itemSubtotalPaise);

  return (
    <CartContext.Provider
      value={{
        seller,
        items,
        quickItems,
        quickStore,
        addQuickItem,
        updateQuickQuantity,
        removeQuickItem,
        fulfilmentMode,
        setFulfilmentMode,
        addItem,
        forceAddItem,
        updateQuantity,
        removeItem,
        clearCart,
        itemSubtotalPaise,
        deliveryFeePaise,
        packagingFeePaise,
        platformFeePaise,
        totalPaise,
        isMinimumOrderMet,
        minOrderShortfallPaise,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
