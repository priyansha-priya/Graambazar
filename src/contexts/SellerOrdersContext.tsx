import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useSeller } from './SellerContext';
import { sellerOrderGroup, type ManagedStore, type SellerOrder } from '../types/sellerOrders';
import { apiGet, apiSend } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';

/**
 * The seller portal's real stores and orders: `GET /api/seller/my-stores` (owned stores, or every
 * store for an admin) and the chosen store's `GET /api/seller/:sellerCode/orders`, refreshed every
 * 15 s. Actions go to `PATCH /api/seller/:sellerCode/orders/:orderNumber/status`; the server
 * decides which actions exist (`nextActions`).
 */
const POLL_MS = 15_000;
const STORE_KEY = 'grambazaar_seller_store';
const NO_STORES: ManagedStore[] = [];
const NO_ORDERS: SellerOrder[] = [];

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
  const queryClient = useQueryClient();
  const userId = authUser?.uid ?? null;

  // The user's stores. A failed load counts as no stores (as before).
  const storesKey = queryKeys.myStores(userId ?? '');
  const storesQuery = useQuery({
    queryKey: storesKey,
    queryFn: () => apiGet<{ stores?: ManagedStore[] }>('/api/seller/my-stores').then((d) => d.stores ?? []),
    enabled: !!userId,
  });
  const stores = userId ? (storesQuery.data ?? NO_STORES) : NO_STORES;
  // reloadStores (after a partner registration is approved) counts as loading until it lands, so
  // "checking your store" screens wait for the new list. Background refreshes don't.
  const [storesReloading, setStoresReloading] = useState(false);
  const { refetch: refetchStores } = storesQuery;
  const reloadStores = useCallback(() => {
    setStoresReloading(true);
    void refetchStores().finally(() => setStoresReloading(false));
  }, [refetchStores]);
  const storesLoading = authLoading || (!!userId && storesQuery.isPending) || storesReloading;

  const [storeId, setStoreId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORE_KEY);
    } catch {
      return null;
    }
  });
  const store = stores.find((s) => s.id === storeId) ?? stores[0] ?? null;
  const currentStoreId = store?.id ?? null;

  // The other seller screens (SellerContext) work on the same store; with no store (signed out,
  // or an account without one) SellerContext drops the previous user's store.
  useEffect(() => {
    if (storesLoading) return;
    if (store) {
      if (currentSeller?.id !== store.id || currentSeller.isPaused !== store.isPaused || currentSeller.publicName !== store.name) {
        followStore(store);
      }
    } else {
      clearStore();
    }
  }, [store, storesLoading, currentSeller?.id, currentSeller?.isPaused, currentSeller?.publicName, followStore, clearStore]);

  const selectStore = useCallback((id: string) => {
    setStoreId(id);
    try {
      localStorage.setItem(STORE_KEY, id);
    } catch {
      // Remembering the store is only a convenience.
    }
  }, []);

  // The chosen store's orders, refreshed every 15 s, also in a background tab (the new-order beep).
  const ordersKey = queryKeys.sellerOrders(currentStoreId ?? '');
  const ordersQuery = useQuery({
    queryKey: ordersKey,
    queryFn: () =>
      apiGet<{ orders?: SellerOrder[] }>(`/api/seller/${encodeURIComponent(currentStoreId!)}/orders`, 'Unable to load orders.').then(
        (d) => d.orders ?? []
      ),
    enabled: !!currentStoreId,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
  });
  const orders = currentStoreId ? (ordersQuery.data ?? NO_ORDERS) : NO_ORDERS;
  const hasOrders = !!currentStoreId && ordersQuery.data !== undefined;
  const { refetch: refetchOrders, dataUpdatedAt } = ordersQuery;

  // Beep when a NEW order shows up that this store's list didn't have before. After a store is
  // chosen, the first list fetched from then on only records what is there; a cached list from an
  // earlier visit is skipped, so switching back to a store never beeps for orders that came in meanwhile.
  const seenNew = useRef<{ storeId: string | null; since: number; numbers: Set<string> | null }>({
    storeId: null,
    since: 0,
    numbers: null,
  });
  const buzzerRef = useRef(isBuzzerEnabled);
  buzzerRef.current = isBuzzerEnabled;
  useEffect(() => {
    if (!currentStoreId) return;
    let seen = seenNew.current;
    if (seen.storeId !== currentStoreId) seen = seenNew.current = { storeId: currentStoreId, since: Date.now(), numbers: null };
    if (!ordersQuery.data || dataUpdatedAt < seen.since) return;
    const newNumbers = ordersQuery.data.filter((o) => sellerOrderGroup(o.status) === 'NEW').map((o) => o.orderNumber);
    if (!seen.numbers) {
      seen.numbers = new Set(newNumbers);
      return;
    }
    const known = seen.numbers;
    if (buzzerRef.current && newNumbers.some((n) => !known.has(n))) playNewOrderSound();
    newNumbers.forEach((n) => known.add(n));
  }, [currentStoreId, ordersQuery.data, dataUpdatedAt]);

  const refresh = useCallback(async () => {
    if (currentStoreId) await refetchOrders();
  }, [currentStoreId, refetchOrders]);

  const actMutation = useMutation({
    mutationFn: ({ storeId: id, orderNumber, status, reason }: { storeId: string; orderNumber: string; status: string; reason?: string }) =>
      apiSend(
        `/api/seller/${encodeURIComponent(id)}/orders/${encodeURIComponent(orderNumber)}/status`,
        'PATCH',
        { status, reason: reason?.trim() || undefined },
        'Unable to update this order.'
      ),
    // Success or not, show the server's current list (another device may have moved the order).
    onSettled: (_data, _error, { storeId: id }) => queryClient.invalidateQueries({ queryKey: queryKeys.sellerOrders(id) }),
  });
  const { mutateAsync: actAsync } = actMutation;
  const act = useCallback(
    async (orderNumber: string, status: string, reason?: string) => {
      if (!currentStoreId) return;
      await actAsync({ storeId: currentStoreId, orderNumber, status, reason });
    },
    [currentStoreId, actAsync]
  );

  const pauseMutation = useMutation({
    mutationFn: ({ storeId: id, paused }: { storeId: string; paused: boolean }) =>
      apiSend<{ status?: { isPaused: boolean } }>(
        `/api/seller/${encodeURIComponent(id)}/pause`,
        'PATCH',
        { isPaused: paused },
        'Unable to change the store status.'
      ).then((d) => {
        if (!d.status) throw new Error('Unable to change the store status.');
        return d.status;
      }),
    onSuccess: async ({ isPaused }, { storeId: id }) => {
      // A store-list refresh that started before the pause must not overwrite it.
      await queryClient.cancelQueries({ queryKey: storesKey });
      queryClient.setQueryData<ManagedStore[]>(storesKey, (prev) => prev?.map((s) => (s.id === id ? { ...s, isPaused } : s)));
    },
  });
  const { mutateAsync: pauseAsync, isPending: pausing } = pauseMutation;
  const setPaused = useCallback(
    async (paused: boolean) => {
      if (!currentStoreId) return;
      await pauseAsync({ storeId: currentStoreId, paused });
    },
    [currentStoreId, pauseAsync]
  );

  // A store with no list yet is loading while a fetch runs, even if its last attempt failed (a
  // switch back to it shows the skeleton, not the old error).
  const ordersLoading = !!currentStoreId && !ordersQuery.data && (ordersQuery.isPending || ordersQuery.isFetching);
  const error = currentStoreId && ordersQuery.error && !ordersLoading ? ordersQuery.error.message : '';
  const value = useMemo<SellerOrdersContextType>(
    () => ({
      stores,
      storesLoading,
      reloadStores,
      store,
      selectStore,
      orders,
      ordersLoading,
      ordersStoreId: hasOrders ? currentStoreId : null,
      error,
      lastUpdated: hasOrders && dataUpdatedAt ? new Date(dataUpdatedAt) : null,
      newOrderCount: orders.filter((o) => sellerOrderGroup(o.status) === 'NEW').length,
      refresh,
      act,
      setPaused,
      pausing,
    }),
    [stores, storesLoading, reloadStores, store, selectStore, orders, currentStoreId, ordersLoading, hasOrders, error, dataUpdatedAt, refresh, act, setPaused, pausing]
  );

  return <SellerOrdersContext.Provider value={value}>{children}</SellerOrdersContext.Provider>;
};

export function useSellerOrders(): SellerOrdersContextType {
  const context = useContext(SellerOrdersContext);
  if (!context) throw new Error('useSellerOrders must be used within a SellerOrdersProvider');
  return context;
}
