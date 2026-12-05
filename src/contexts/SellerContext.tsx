import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { Seller } from '../types/merchant';
import type { ManagedStore } from '../types/sellerOrders';
import { MOCK_SELLERS } from '../constants/mockData';
import { useAuth } from './AuthContext';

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
  activeSeller: Seller;
  allSellers: Seller[];
  setActiveSellerId: (sellerId: string) => void;
  /** Makes the real store chosen in SellerOrdersContext the active seller (name, address, pause). */
  followStore: (store: ManagedStore) => void;
  /** Forgets the real store (signed out, or no store): back to the demo default. */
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



export const SellerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { authUser, getAuthHeaders } = useAuth();

  const [activeSellerId, setActiveSellerId] = useState<string>(() => {
    return localStorage.getItem('grambazaar_active_seller_id') || 'seller_gupta_kirana';
  });

  // Base seller metadata hydrated with live operational profiles from PostgreSQL
  const [sellers, setSellers] = useState<Seller[]>(MOCK_SELLERS);
  const [isBuzzerEnabled, setIsBuzzerEnabled] = useState<boolean>(true);
  const [runners, setRunners] = useState<InHouseRunner[]>([]);
  // The real store chosen from GET /api/seller/my-stores (followStore); null until then. The
  // remembered or demo store id alone is no reason to call the store's private routes.
  const [managedStoreId, setManagedStoreId] = useState<string | null>(null);

  const hydrateSellerProfiles = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/seller-profiles');
      if (!res.ok) return;
      const data = (await res.json()) as {
        profiles?: Array<{
          id: string;
          publicName: string;
          contactPhone: string;
          upiId: string;
          deliveryRadiusKm: number;
          openingHours: string;
          isOpenNow: boolean;
          isPaused: boolean;
          minimumOrderPaise: number;
          packagingFeePaise: number;
          deliveryFeePaise: number;
        }>;
      };
      if (!Array.isArray(data.profiles) || data.profiles.length === 0) return;

      const profileMap = new Map(data.profiles.map((p) => [p.id, p]));
      setSellers((prev) =>
        prev.map((seller) => {
          const dbProf = profileMap.get(seller.id);
          return dbProf
            ? {
                ...seller,
                publicName: dbProf.publicName || seller.publicName,
                contactPhone: dbProf.contactPhone || seller.contactPhone,
                upiId: dbProf.upiId,
                deliveryRadiusKm: dbProf.deliveryRadiusKm,
                openingHoursText: dbProf.openingHours,
                isOpenNow: dbProf.isOpenNow,
                isPaused: dbProf.isPaused,
                minimumOrderPaise: dbProf.minimumOrderPaise,
                packagingFeePaise: dbProf.packagingFeePaise,
                deliveryFeePaise: dbProf.deliveryFeePaise,
              }
            : seller;
        })
      );
    } catch (error) {
      console.error('Failed to hydrate partner profiles from PostgreSQL:', error);
    }
  }, []);

  const runnersRequest = useRef(0);
  const runnersFor = useRef<string | null>(null);
  const refreshSellerRunners = useCallback(async () => {
    // Only the latest request may set the list (a slow reply for the previous store is ignored).
    const requestId = ++runnersRequest.current;
    // A reload for the same store keeps the list on screen; another store or user starts empty.
    const key = authUser && managedStoreId === activeSellerId ? `${authUser.uid}:${activeSellerId}` : null;
    if (runnersFor.current !== key) setRunners([]);
    runnersFor.current = key;
    if (!key) return;
    try {
      const headers = await getAuthHeaders();
      if (!headers) return;
      const res = await fetch(
        `/api/seller/${encodeURIComponent(activeSellerId)}/runners`,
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
  }, [activeSellerId, managedStoreId, authUser, getAuthHeaders]);

  useEffect(() => {
    void hydrateSellerProfiles();
  }, [hydrateSellerProfiles]);

  useEffect(() => {
    void refreshSellerRunners();
  }, [refreshSellerRunners]);

  useEffect(() => {
    localStorage.setItem('grambazaar_active_seller_id', activeSellerId);
  }, [activeSellerId]);

  const activeSeller =
    sellers.find((s) => s.id === activeSellerId) || sellers[0];

  const followStore = useCallback((store: ManagedStore) => {
    const villageName = store.locality || store.city;
    const primaryVertical: Seller['primaryVertical'] = store.verticals[0] === 'FOOD' ? 'FOOD' : 'GROCERY';
    setSellers((prev) => {
      const current = prev.find((s) => s.id === store.id);
      if (current) {
        const unchanged =
          current.publicName === store.name &&
          current.contactPhone === store.contactPhone &&
          current.addressLine === store.addressLine &&
          current.villageName === villageName &&
          current.primaryVertical === primaryVertical &&
          current.isPaused === store.isPaused;
        // Same values: keep the same array, so screens keyed on activeSeller don't reset.
        if (unchanged) return prev;
        return prev.map((s) =>
          s.id === store.id
            ? {
                ...s,
                publicName: store.name,
                contactPhone: store.contactPhone,
                addressLine: store.addressLine,
                villageName,
                primaryVertical,
                isPaused: store.isPaused,
              }
            : s
        );
      }
      // A real store the demo list doesn't have: only the fields the screens show are real.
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
      return [...prev, seller];
    });
    setActiveSellerId(store.id);
    setManagedStoreId(store.id);
  }, []);

  const clearStore = useCallback(() => {
    setManagedStoreId(null);
    const demoIds = new Set(MOCK_SELLERS.map((s) => s.id));
    setSellers((prev) => (prev.every((s) => demoIds.has(s.id)) ? prev : prev.filter((s) => demoIds.has(s.id))));
    setActiveSellerId((prev) => (demoIds.has(prev) ? prev : MOCK_SELLERS[0].id));
  }, []);

  const updateSellerProfile = async (
    patch: SellerProfileUpdatePayload
  ): Promise<{ success: boolean; message: string }> => {
    const targetId = activeSeller.id;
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

      setSellers((prev) =>
        prev.map((s) =>
          s.id === targetId
            ? {
                ...s,
                publicName: data.profile!.publicName,
                contactPhone: data.profile!.contactPhone,
                upiId: data.profile!.upiId,
                deliveryRadiusKm: data.profile!.deliveryRadiusKm,
                openingHoursText: data.profile!.openingHours,
                minimumOrderPaise: data.profile!.minimumOrderPaise,
                packagingFeePaise: data.profile!.packagingFeePaise,
                deliveryFeePaise: data.profile!.deliveryFeePaise,
              }
            : s
        )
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
    const headers = await getAuthHeaders();
    if (!headers) {
      return { success: false, message: 'Please sign in first to add a delivery runner.' };
    }
    try {
      const res = await fetch(
        `/api/seller/${encodeURIComponent(activeSeller.id)}/runners`,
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
    const target = runners.find((r) => r.id === runnerId);
    if (!target) return;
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
          `/api/seller/${encodeURIComponent(activeSeller.id)}/runners/${encodeURIComponent(runnerId)}`,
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
    setRunners((prev) => prev.filter((r) => r.id !== runnerId));
    void (async () => {
      try {
        const headers = await getAuthHeaders();
        if (!headers) {
          void refreshSellerRunners();
          return;
        }
        const res = await fetch(
          `/api/seller/${encodeURIComponent(activeSeller.id)}/runners/${encodeURIComponent(runnerId)}`,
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
    setIsBuzzerEnabled((prev) => !prev);
  };

  const assignRunnerToOrder = (orderNumberOrId: string, runnerId: string) => {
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
          `/api/seller/${encodeURIComponent(activeSeller.id)}/orders/${encodeURIComponent(orderNumberOrId)}/assign-runner`,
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
        activeSeller,
        allSellers: sellers,
        setActiveSellerId,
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
