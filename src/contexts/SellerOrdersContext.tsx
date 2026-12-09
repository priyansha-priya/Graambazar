import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useSeller } from './SellerContext';
import { sellerOrderGroup, type ManagedStore, type SellerOrder } from '../types/sellerOrders';
import { apiGet, apiSend } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { usePush } from '../features/push/usePush';
import {
  EMPTY_RING,
  audioLocked,
  muteRing,
  nextRingState,
  onAudioStateChange,
  playRing,
  unlockAudio,
  type RingState,
} from '../features/seller/orderBuzzer';

/**
 * The seller portal's real stores and orders: `GET /api/seller/my-stores` (owned stores, or every
 * store for an admin) and the chosen store's `GET /api/seller/:sellerCode/orders`. A push for a
 * Partner page refreshes the orders at once (App.tsx); polling is the backup: every 60 s with push
 * on, every 15 s without. Actions go to `PATCH /api/seller/:sellerCode/orders/:orderNumber/status`;
 * the server decides which actions exist (`nextActions`).
 */
const POLL_MS = 15_000;
const POLL_WITH_PUSH_MS = 60_000;
const RING_EVERY_MS = 3_000;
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
  /** New orders that came in while the portal was open and still wait for accept / reject. */
  ringingCount: number;
  /** Stops the ring for the orders ringing now. */
  muteRinging: () => void;
  /** True while the browser blocks sound (no tap yet) and the buzzer is on. */
  soundLocked: boolean;
  /** Plays one ring (also unlocks sound; call it from a tap). */
  testSound: () => void;
  /** Pauses or resumes the chosen store (`PATCH /api/seller/:sellerCode/pause`). */
  setPaused: (paused: boolean) => Promise<void>;
  /** True while a pause / resume request is in flight (every pause control waits for it). */
  pausing: boolean;
}

const SellerOrdersContext = createContext<SellerOrdersContextType | undefined>(undefined);

export const SellerOrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser, authLoading } = useAuth();
  const { isBuzzerEnabled, followStore, clearStore, currentSeller } = useSeller();
  const queryClient = useQueryClient();
  const userId = authUser?.uid ?? null;
  const pushOn = usePush().state === 'on';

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

  // The chosen store's orders, refreshed also in a background tab (the buzzer) and on focus.
  const ordersKey = queryKeys.sellerOrders(currentStoreId ?? '');
  const ordersQuery = useQuery({
    queryKey: ordersKey,
    queryFn: () =>
      apiGet<{ orders?: SellerOrder[] }>(`/api/seller/${encodeURIComponent(currentStoreId!)}/orders`, 'Unable to load orders.').then(
        (d) => d.orders ?? []
      ),
    enabled: !!currentStoreId,
    // Coming back to the tab refetches unless the list is only seconds old.
    staleTime: 5_000,
    refetchInterval: pushOn ? POLL_WITH_PUSH_MS : POLL_MS,
    refetchIntervalInBackground: true,
  });
  const orders = currentStoreId ? (ordersQuery.data ?? NO_ORDERS) : NO_ORDERS;
  const hasOrders = !!currentStoreId && ordersQuery.data !== undefined;
  const { refetch: refetchOrders, dataUpdatedAt } = ordersQuery;

  // Ring for a NEW order this store's list didn't have before, until it is accepted or rejected
  // (or muted). After a store is chosen, the first list fetched from then on only records what is
  // there; a cached list from an earlier visit is skipped, so switching back to a store never rings
  // for orders that came in meanwhile.
  const [ring, setRing] = useState<{ storeId: string | null; since: number; state: RingState }>({
    storeId: null,
    since: 0,
    state: EMPTY_RING,
  });
  useEffect(() => {
    if (!currentStoreId) return;
    setRing((prev) => {
      const current = prev.storeId === currentStoreId ? prev : { storeId: currentStoreId, since: Date.now(), state: EMPTY_RING };
      if (!ordersQuery.data || dataUpdatedAt < current.since) return current;
      const newNumbers = ordersQuery.data.filter((o) => sellerOrderGroup(o.status) === 'NEW').map((o) => o.orderNumber);
      return { ...current, state: nextRingState(current.state, newNumbers) };
    });
  }, [currentStoreId, ordersQuery.data, dataUpdatedAt]);
  const ringingCount = ring.storeId === currentStoreId ? ring.state.ringing.size : 0;
  const muteRinging = useCallback(() => setRing((prev) => ({ ...prev, state: muteRing(prev.state) })), []);

  // Browsers block sound until the first tap or key press: unlock on the first one in the portal.
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (!currentStoreId) return;
    setLocked(audioLocked());
    const unsubscribe = onAudioStateChange(() => setLocked(audioLocked()));
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, [currentStoreId]);
  const testSound = useCallback(() => {
    unlockAudio();
    // resume() is async: ring once it has run.
    window.setTimeout(playRing, 50);
  }, []);

  // While orders ring: the sound and a phone buzz every 3 s (buzzer on), and the count in the tab title.
  useEffect(() => {
    if (!ringingCount) return;
    const title = document.title;
    document.title = `(${ringingCount}) New order${ringingCount > 1 ? 's' : ''} · ${title}`;
    const alert = () => {
      if (!isBuzzerEnabled) return;
      playRing();
      navigator.vibrate?.([300, 150, 300]);
    };
    alert();
    const timer = window.setInterval(alert, RING_EVERY_MS);
    return () => {
      window.clearInterval(timer);
      document.title = title;
    };
  }, [ringingCount, isBuzzerEnabled]);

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
      // The Partner is handling it: stop its ring at the tap (the request waits for the refreshed list).
      setRing((prev) => {
        if (!prev.state.ringing.has(orderNumber)) return prev;
        const ringing = new Set(prev.state.ringing);
        ringing.delete(orderNumber);
        return { ...prev, state: { ...prev.state, ringing } };
      });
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
      ringingCount,
      muteRinging,
      soundLocked: locked && isBuzzerEnabled,
      testSound,
      setPaused,
      pausing,
    }),
    [stores, storesLoading, reloadStores, store, selectStore, orders, currentStoreId, ordersLoading, hasOrders, error, dataUpdatedAt, refresh, act, ringingCount, muteRinging, locked, isBuzzerEnabled, testSound, setPaused, pausing]
  );

  return <SellerOrdersContext.Provider value={value}>{children}</SellerOrdersContext.Provider>;
};

export function useSellerOrders(): SellerOrdersContextType {
  const context = useContext(SellerOrdersContext);
  if (!context) throw new Error('useSellerOrders must be used within a SellerOrdersProvider');
  return context;
}
