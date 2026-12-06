import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { useSeller } from './SellerContext';
import { sellerOrderGroup, type ManagedStore, type SellerOrder } from '../types/sellerOrders';

/**
 * The seller portal's real stores and orders: `GET /api/seller/my-stores` (owned stores, or every
 * store for an admin) and the chosen store's `GET /api/seller/:sellerCode/orders`, refreshed every
 * 15 s. Actions go to `PATCH /api/seller/:sellerCode/orders/:orderNumber/status`; the server
 * decides which actions exist (`nextActions`).
 */
const POLL_MS = 15_000;
const STORE_KEY = 'grambazaar_seller_store';

interface SellerOrdersContextType {
  stores: ManagedStore[];
  storesLoading: boolean;
  /** Loads `my-stores` again (e.g. after a partner registration was approved). */
  reloadStores: () => void;
  store: ManagedStore | null;
  selectStore: (storeId: string) => void;
  orders: SellerOrder[];
  /** True until the chosen store's first order list arrives. */
  ordersLoading: boolean;
  /** The store the current `orders` were loaded for (null until its first list arrives). */
  ordersStoreId: string | null;
  error: string;
  lastUpdated: Date | null;
  /** Orders waiting for the shop to accept. */
  newOrderCount: number;
  refresh: () => Promise<void>;
  act: (orderNumber: string, status: string, reason?: string) => Promise<void>;
  /** Pauses or resumes the chosen store (`PATCH /api/seller/:sellerCode/pause`). */
  setPaused: (paused: boolean) => Promise<void>;
  /** True while a pause / resume request is in flight (every pause control waits for it). */
  pausing: boolean;
}

const SellerOrdersContext = createContext<SellerOrdersContextType | undefined>(undefined);

/** A short two-tone beep for a new order (no audio file needed). */
function playNewOrderSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.17);
    });
    window.setTimeout(() => void ctx.close(), 600);
  } catch {
    // Sound is a convenience; browsers may block it until the page is interacted with.
  }
}

export const SellerOrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser, authLoading } = useAuth();
  const { isBuzzerEnabled, followStore, clearStore, currentSeller } = useSeller();
  const userId = authUser?.uid ?? null;

  const [stores, setStores] = useState<ManagedStore[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storesVersion, setStoresVersion] = useState(0);
  /** The user whose stores are loaded (right after a sign-in they are not yet). */
  const [storesFor, setStoresFor] = useState<string | null>(null);
  const reloadStores = useCallback(() => setStoresVersion((v) => v + 1), []);
  const [storeId, setStoreId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORE_KEY);
    } catch {
      return null;
    }
  });
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersStoreId, setOrdersStoreId] = useState<string | null>(null);
  const [pausing, setPausing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const requestId = useRef(0);
  /** New-order numbers already seen, so only genuinely new ones beep. */
  const seenNew = useRef<Set<string> | null>(null);
  const buzzerRef = useRef(isBuzzerEnabled);
  buzzerRef.current = isBuzzerEnabled;

  // The user's stores. A reload for the same user (reloadStores) keeps the current list on screen
  // until the new one arrives; another user starts empty.
  const storesUserRef = useRef<string | null>(null);
  useEffect(() => {
    if (authLoading) return;
    if (storesUserRef.current !== userId) setStores([]);
    storesUserRef.current = userId;
    if (!userId) {
      setStoresLoading(false);
      setStoresFor(null);
      return;
    }
    let cancelled = false;
    setStoresLoading(true);
    fetch('/api/seller/my-stores')
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as { stores?: ManagedStore[] };
        if (!cancelled) setStores(response.ok ? data.stores ?? [] : []);
      })
      .catch(() => !cancelled && setStores([]))
      .finally(() => {
        if (cancelled) return;
        setStoresLoading(false);
        setStoresFor(userId);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, authLoading, storesVersion]);

  const store = stores.find((s) => s.id === storeId) ?? stores[0] ?? null;
  const currentStoreId = store?.id ?? null;
  // The chosen store for callbacks, so a change to its fields (pause) doesn't restart polling.
  const storeRef = useRef(store);
  storeRef.current = store;

  // The other seller screens (SellerContext) work on the same store; with no store (signed out,
  // or an account without one) SellerContext drops the previous user's store.
  useEffect(() => {
    if (authLoading || storesLoading) return;
    if (store) {
      if (currentSeller?.id !== store.id || currentSeller.isPaused !== store.isPaused || currentSeller.publicName !== store.name) {
        followStore(store);
      }
    } else {
      clearStore();
    }
  }, [store, authLoading, storesLoading, currentSeller?.id, currentSeller?.isPaused, currentSeller?.publicName, followStore, clearStore]);

  const selectStore = useCallback((id: string) => {
    setStoreId(id);
    try {
      localStorage.setItem(STORE_KEY, id);
    } catch {
      // Remembering the store is only a convenience.
    }
  }, []);

  const refresh = useCallback(async () => {
    const current = storeRef.current;
    if (!current) return;
    const id = ++requestId.current;
    try {
      const response = await fetch(`/api/seller/${encodeURIComponent(current.id)}/orders`);
      const data = (await response.json().catch(() => ({}))) as { orders?: SellerOrder[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Unable to load orders.');
      if (id !== requestId.current) return;
      const next = data.orders ?? [];
      const newNumbers = next.filter((o) => sellerOrderGroup(o.status) === 'NEW').map((o) => o.orderNumber);
      if (seenNew.current && buzzerRef.current && newNumbers.some((n) => !seenNew.current!.has(n))) playNewOrderSound();
      seenNew.current = new Set([...(seenNew.current ?? []), ...newNumbers]);
      setOrders(next);
      setOrdersStoreId(current.id);
      setError('');
      setLastUpdated(new Date());
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      if (id === requestId.current) setOrdersLoading(false);
    }
  }, []);

  // Load the chosen store's orders, then keep them fresh (only a different store starts over).
  useEffect(() => {
    requestId.current += 1;
    seenNew.current = null;
    setOrders([]);
    setOrdersStoreId(null);
    setError('');
    setLastUpdated(null);
    if (!currentStoreId) return;
    setOrdersLoading(true);
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [currentStoreId, refresh]);

  const act = useCallback(
    async (orderNumber: string, status: string, reason?: string) => {
      const current = storeRef.current;
      if (!current) return;
      const response = await fetch(
        `/api/seller/${encodeURIComponent(current.id)}/orders/${encodeURIComponent(orderNumber)}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, reason: reason?.trim() || undefined }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        await refresh();
        throw new Error(data.error || 'Unable to update this order.');
      }
      await refresh();
    },
    [refresh]
  );

  const setPaused = useCallback(
    async (paused: boolean) => {
      const current = storeRef.current;
      if (!current) return;
      setPausing(true);
      try {
        const response = await fetch(`/api/seller/${encodeURIComponent(current.id)}/pause`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isPaused: paused }),
        });
        const data = (await response.json().catch(() => ({}))) as { status?: { isPaused: boolean }; error?: string };
        if (!response.ok || !data.status) throw new Error(data.error || 'Unable to change the store status.');
        const isPaused = data.status.isPaused;
        setStores((prev) => prev.map((s) => (s.id === current.id ? { ...s, isPaused } : s)));
      } finally {
        setPausing(false);
      }
    },
    []
  );

  const value = useMemo<SellerOrdersContextType>(
    () => ({
      stores,
      storesLoading: storesLoading || storesFor !== userId,
      reloadStores,
      store,
      selectStore,
      orders,
      ordersLoading,
      ordersStoreId,
      error,
      lastUpdated,
      newOrderCount: orders.filter((o) => sellerOrderGroup(o.status) === 'NEW').length,
      refresh,
      act,
      setPaused,
      pausing,
    }),
    [stores, storesLoading, storesFor, userId, reloadStores, store, selectStore, orders, ordersLoading, ordersStoreId, error, lastUpdated, refresh, act, setPaused, pausing]
  );

  return <SellerOrdersContext.Provider value={value}>{children}</SellerOrdersContext.Provider>;
};

export function useSellerOrders(): SellerOrdersContextType {
  const context = useContext(SellerOrdersContext);
  if (!context) throw new Error('useSellerOrders must be used within a SellerOrdersProvider');
  return context;
}
