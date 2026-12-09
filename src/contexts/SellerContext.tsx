import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import { Seller } from '../types/merchant';
import type { ManagedStore } from '../types/sellerOrders';
import { useAuth } from './AuthContext';
import { saveBuzzerEnabled, savedBuzzerEnabled, unlockAudio } from '../features/seller/orderBuzzer';

export interface InHouseRunner {
  id: string;
  name: string;
  phone: string;
  role: 'Shop Runner' | 'Delivery Staff' | 'Family Helper';
  activeOrdersCount: number;
  isAvailable: boolean;
}

export interface SellerProfileUpdatePayload {
  publicName?: string;
  contactPhone?: string;
  upiId?: string;
  deliveryRadiusKm?: number;
  openingHours?: string;
  minimumOrderPaise?: number;
  packagingFeePaise?: number;
  deliveryFeePaise?: number;
}

interface SellerContextType {
  /** The real store chosen in SellerOrdersContext (my-stores); null while loading or with no store. */
  currentSeller: Seller | null;
  /**
   * Udhari only (its files are not to be edited and expect a store object): `currentSeller`, or a
   * blank record with an empty id and name when there is no store. Never a demo store. New code
   * uses `currentSeller`.
   */
  activeSeller: Seller;
  /** The followed store alone (empty with no store). */
  allSellers: Seller[];
  /** Makes the real store chosen in SellerOrdersContext the current seller (name, address, pause). */
  followStore: (store: ManagedStore) => void;
  /** Forgets the real store (signed out, or no store). */
  clearStore: () => void;
  updateSellerProfile: (
    patch: SellerProfileUpdatePayload
  ) => Promise<{ success: boolean; message: string }>;
  isBuzzerEnabled: boolean;
  toggleBuzzer: () => void;
  runners: InHouseRunner[];
  addRunner: (runner: {
    name: string;
    phone: string;
    role: InHouseRunner['role'];
  }) => Promise<{ success: boolean; message: string }>;
  toggleRunnerAvailability: (runnerId: string) => void;
  deleteRunner: (runnerId: string) => void;
  assignRunnerToOrder: (orderNumberOrId: string, runnerId: string) => void;
  refreshSellerRunners: () => Promise<void>;
}

const SellerContext = createContext<SellerContextType | undefined>(undefined);

/** What `activeSeller` holds with no store, for Udhari only: blank, never a demo store. */
const NO_STORE: Seller = {
  id: '',
  ownerUserId: '',
  publicName: '',
  sellerType: 'KIRANA',
  primaryVertical: 'GROCERY',
  contactPhone: '',
  villageId: '',
  villageName: '',
  serviceableVillageIds: [],
  addressLine: '',
  status: 'APPROVED',
  isOpenNow: false,
  isPaused: true,
  fulfilmentModes: [],
  deliveryRadiusKm: 0,
  minimumOrderPaise: 0,
  packagingFeePaise: 0,
  deliveryFeePaise: 0,
  operatingHours: { openingTime: '', closingTime: '', closedDays: [] },
  rating: 0,
  reviewCount: 0,
  createdAt: '',
};

export const SellerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { authUser, getAuthHeaders } = useAuth();

  // The real store chosen from GET /api/seller/my-stores (followStore); null until then and with
  // no store. Only this store's private routes are ever called.
  const [currentSeller, setCurrentSeller] = useState<Seller | null>(null);
  const currentSellerId = currentSeller?.id ?? null;
  const [isBuzzerEnabled, setIsBuzzerEnabled] = useState<boolean>(savedBuzzerEnabled);
  const [runners, setRunners] = useState<InHouseRunner[]>([]);

  // The store choice used to be remembered here (demo default included); SellerOrdersContext
  // remembers it now.
  useEffect(() => {
    try {
      localStorage.removeItem('grambazaar_active_seller_id');
    } catch {
      // Storage may be unavailable; the key is unused either way.
    }
  }, []);

  const runnersRequest = useRef(0);
  const runnersFor = useRef<string | null>(null);
  const refreshSellerRunners = useCallback(async () => {
    // Only the latest request may set the list (a slow reply for the previous store is ignored).
    const requestId = ++runnersRequest.current;
    // A reload for the same store keeps the list on screen; another store or user starts empty.
    const key = authUser && currentSellerId ? `${authUser.uid}:${currentSellerId}` : null;
    if (runnersFor.current !== key) setRunners([]);
    runnersFor.current = key;
    if (!key || !currentSellerId) return;
    try {
      const headers = await getAuthHeaders();
      if (!headers) return;
      const res = await fetch(
        `/api/seller/${encodeURIComponent(currentSellerId)}/runners`,
        { headers }
      );
      if (!res.ok || requestId !== runnersRequest.current) return;
      const data = (await res.json()) as { runners?: InHouseRunner[] };
      if (requestId === runnersRequest.current && Array.isArray(data.runners)) {
        setRunners(data.runners);
      }
    } catch (error) {
      console.error('Failed to load partner runners from PostgreSQL:', error);
    }
  }, [currentSellerId, authUser, getAuthHeaders]);

  useEffect(() => {
    void refreshSellerRunners();
  }, [refreshSellerRunners]);

  const activeSeller = currentSeller ?? NO_STORE;
  const allSellers = useMemo(() => (currentSeller ? [currentSeller] : []), [currentSeller]);

  const followStore = useCallback((store: ManagedStore) => {
    const villageName = store.locality || store.city;
    const primaryVertical: Seller['primaryVertical'] = store.verticals[0] === 'FOOD' ? 'FOOD' : 'GROCERY';
    setCurrentSeller((current) => {
      if (current && current.id === store.id) {
        const unchanged =
          current.publicName === store.name &&
          current.contactPhone === store.contactPhone &&
          current.addressLine === store.addressLine &&
          current.villageName === villageName &&
          current.primaryVertical === primaryVertical &&
          current.isPaused === store.isPaused;
        // Same values: keep the same object, so screens keyed on the store don't reset.
        if (unchanged) return current;
        return {
          ...current,
          publicName: store.name,
          contactPhone: store.contactPhone,
          addressLine: store.addressLine,
          villageName,
          primaryVertical,
          isPaused: store.isPaused,
        };
      }
      // Built from my-stores: only the fields the screens show are real (Settings loads the rest).
      const seller: Seller = {
        id: store.id,
        ownerUserId: '',
        publicName: store.name,
        sellerType: primaryVertical === 'FOOD' ? 'RESTAURANT' : 'KIRANA',
        primaryVertical,
        contactPhone: store.contactPhone,
        villageId: store.pincode,
        villageName,
        serviceableVillageIds: [store.pincode],
        addressLine: store.addressLine,
        status: 'APPROVED',
        isOpenNow: !store.isPaused,
        isPaused: store.isPaused,
        fulfilmentModes: [
          ...(store.offersDelivery ? (['DELIVERY'] as const) : []),
          ...(store.offersPickup ? (['PICKUP'] as const) : []),
        ],
        deliveryRadiusKm: 0,
        minimumOrderPaise: 0,
        packagingFeePaise: 0,
        deliveryFeePaise: 0,
        operatingHours: { openingTime: '', closingTime: '', closedDays: [] },
        rating: 0,
        reviewCount: 0,
        createdAt: '',
      };
      return seller;
    });
  }, []);

  const clearStore = useCallback(() => {
    setCurrentSeller(null);
  }, []);

  const updateSellerProfile = async (
    patch: SellerProfileUpdatePayload
  ): Promise<{ success: boolean; message: string }> => {
    const targetId = currentSellerId;
    if (!targetId) {
      return { success: false, message: 'You have no store yet.' };
    }
    const headers = await getAuthHeaders();
    if (!headers) {
      return {
        success: false,
        message: 'Please sign in first to save store settings to the database.',
      };
    }

    try {
      const res = await fetch(`/api/seller/${encodeURIComponent(targetId)}/profile`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        error?: string;
        profile?: {
          publicName: string;
          contactPhone: string;
          upiId: string;
          deliveryRadiusKm: number;
          openingHours: string;
          minimumOrderPaise: number;
          packagingFeePaise: number;
          deliveryFeePaise: number;
        };
      };

      if (!res.ok || !data.profile) {
        return {
          success: false,
          message: data.error || 'Unable to save store settings.',
        };
      }

      const saved = data.profile;
      setCurrentSeller((s) =>
        s && s.id === targetId
          ? {
              ...s,
              publicName: saved.publicName,
              contactPhone: saved.contactPhone,
              upiId: saved.upiId,
              deliveryRadiusKm: saved.deliveryRadiusKm,
              openingHoursText: saved.openingHours,
              minimumOrderPaise: saved.minimumOrderPaise,
              packagingFeePaise: saved.packagingFeePaise,
              deliveryFeePaise: saved.deliveryFeePaise,
            }
          : s
      );

      return { success: true, message: 'Store profile saved to database.' };
    } catch (error) {
      console.error('Failed to update partner profile:', error);
      return { success: false, message: 'Network error while saving store profile.' };
    }
  };

  const addRunner = async (runner: {
    name: string;
    phone: string;
    role: InHouseRunner['role'];
  }): Promise<{ success: boolean; message: string }> => {
    const storeId = currentSellerId;
    if (!storeId) {
      return { success: false, message: 'You have no store yet.' };
    }
    const headers = await getAuthHeaders();
    if (!headers) {
      return { success: false, message: 'Please sign in first to add a delivery runner.' };
    }
    try {
      const res = await fetch(
        `/api/seller/${encodeURIComponent(storeId)}/runners`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(runner),
        }
      );
      const data = (await res.json()) as { error?: string; runner?: InHouseRunner };
      if (!res.ok || !data.runner) {
        return { success: false, message: data.error || 'Unable to add runner.' };
      }
      setRunners((prev) => [...prev, data.runner!]);
      return { success: true, message: `Added ${data.runner.name} to store fleet.` };
    } catch (error) {
      console.error('Failed to add runner:', error);
      return { success: false, message: 'Network error while adding runner.' };
    }
  };

  const toggleRunnerAvailability = (runnerId: string) => {
    const storeId = currentSellerId;
    const target = runners.find((r) => r.id === runnerId);
    if (!storeId || !target) return;
    const nextAvailable = !target.isAvailable;

    setRunners((prev) =>
      prev.map((r) => (r.id === runnerId ? { ...r, isAvailable: nextAvailable } : r))
    );

    void (async () => {
      try {
        const headers = await getAuthHeaders();
        if (!headers) {
          void refreshSellerRunners();
          return;
        }
        const res = await fetch(
          `/api/seller/${encodeURIComponent(storeId)}/runners/${encodeURIComponent(runnerId)}`,
          {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ isAvailable: nextAvailable }),
          }
        );
        if (!res.ok) {
          void refreshSellerRunners();
        }
      } catch {
        void refreshSellerRunners();
      }
    })();
  };

  const deleteRunner = (runnerId: string) => {
    const storeId = currentSellerId;
    if (!storeId) return;
    setRunners((prev) => prev.filter((r) => r.id !== runnerId));
    void (async () => {
      try {
        const headers = await getAuthHeaders();
        if (!headers) {
          void refreshSellerRunners();
          return;
        }
        const res = await fetch(
          `/api/seller/${encodeURIComponent(storeId)}/runners/${encodeURIComponent(runnerId)}`,
          {
            method: 'DELETE',
            headers,
          }
        );
        if (!res.ok) {
          void refreshSellerRunners();
        }
      } catch {
        void refreshSellerRunners();
      }
    })();
  };

  const toggleBuzzer = () => {
    const next = !isBuzzerEnabled;
    setIsBuzzerEnabled(next);
    saveBuzzerEnabled(next);
    if (next) unlockAudio();
  };

  const assignRunnerToOrder = (orderNumberOrId: string, runnerId: string) => {
    const storeId = currentSellerId;
    if (!storeId) return;
    setRunners((prev) =>
      prev.map((r) =>
        r.id === runnerId
          ? { ...r, activeOrdersCount: r.activeOrdersCount + 1 }
          : r
      )
    );

    void (async () => {
      try {
        const headers = await getAuthHeaders();
        if (!headers) return;
        const res = await fetch(
          `/api/seller/${encodeURIComponent(storeId)}/orders/${encodeURIComponent(orderNumberOrId)}/assign-runner`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ runnerId }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { runner?: InHouseRunner };
          if (data.runner) {
            setRunners((prev) =>
              prev.map((r) => (r.id === runnerId ? data.runner! : r))
            );
          }
        }
      } catch (error) {
        console.error('Failed to persist runner assignment:', error);
      }
    })();
  };

  return (
    <SellerContext.Provider
      value={{
        currentSeller,
        activeSeller,
        allSellers,
        followStore,
        clearStore,
        updateSellerProfile,
        isBuzzerEnabled,
        toggleBuzzer,
        runners,
        addRunner,
        toggleRunnerAvailability,
        deleteRunner,
        assignRunnerToOrder,
        refreshSellerRunners,
      }}
    >
      {children}
    </SellerContext.Provider>
  );
};

export function useSeller(): SellerContextType {
  const context = useContext(SellerContext);
  if (!context) {
    throw new Error('useSeller must be used within a SellerProvider');
  }
  return context;
}
