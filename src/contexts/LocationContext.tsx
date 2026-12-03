import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

export interface LocationContextValue {
  pincode: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  state?: string;
  addressLine?: string;
  savedAddressId?: string;
}

export interface SavedAddress extends Omit<LocationContextValue, 'latitude' | 'longitude'> {
  latitude: number | null;
  longitude: number | null;
  id: string;
  recipientName: string;
  recipientPhone: string;
  landmark: string;
  locality: string | null;
  district: string | null;
  addressLabel: 'Home' | 'Work' | 'Other';
  isDefault: boolean;
  createdAt: string;
}

export interface SellerDeliveryCoverage { available: boolean; distanceKm: number | null; reason?: string }

interface LocationApi {
  serviceable: boolean;
  reason?: string;
  quickStoreId?: string;
  sellers?: Array<{ id: string; name: string; delivery?: SellerDeliveryCoverage }>;
}

interface LocationContextType {
  location: LocationContextValue | null;
  savedAddresses: SavedAddress[];
  addressesLoading: boolean;
  addressError: string | null;
  selectLocation: (next: LocationContextValue) => void;
  refreshAddresses: () => Promise<void>;
  saveAddress: (input: Record<string, unknown>) => Promise<SavedAddress>;
  checkCoverage: (point?: LocationContextValue) => Promise<LocationApi>;
  getCurrentCoordinates: () => Promise<Pick<LocationContextValue, 'latitude' | 'longitude'>>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);
const STORAGE_KEY = 'grambazaar_location';

/**
 * "House 12, Unnao, 209801" (long) or "House 12, 209801" (short). A part that repeats another
 * (e.g. a pincode-only location whose city is empty) is shown once.
 */
export function formatLocation(location: LocationContextValue, form: 'long' | 'short' = 'long'): string {
  const parts = form === 'long'
    ? [location.addressLine, location.city, location.pincode]
    : [location.addressLine || location.city, location.pincode];
  return [...new Set(parts.map((part) => part?.trim()).filter(Boolean))].join(', ');
}

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser } = useAuth();
  const signedIn = Boolean(authUser);
  const [location, setLocation] = useState<LocationContextValue | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) as LocationContextValue : null;
    } catch {
      return null;
    }
  });
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const selectLocation = useCallback((next: LocationContextValue) => {
    setLocation(next);
    if (signedIn) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, [signedIn]);

  // Each load gets a number; a reply that is no longer the latest (the user signed out or another
  // account signed in meanwhile) is ignored, so it can never put an old account's address back.
  const addressRequest = useRef(0);

  const refreshAddresses = useCallback(async () => {
    const request = ++addressRequest.current;
    if (!signedIn) {
      setSavedAddresses([]);
      setAddressError(null);
      return;
    }
    setAddressesLoading(true);
    setAddressError(null);
    try {
      const response = await fetch('/api/addresses');
      const data = await response.json();
      if (request !== addressRequest.current) return;
      if (!response.ok) throw new Error(data.error || 'Unable to load saved addresses.');
      const addresses = (data.addresses || []) as SavedAddress[];
      setSavedAddresses(addresses);
      const chosen = addresses.find((address) => address.isDefault) || addresses[0];
      // A signed-in customer only ever sees their own addresses: with none saved, the location
      // picked earlier as a guest is dropped and they choose again.
      if (!chosen) setLocation(null);
      else selectLocation({
        pincode: chosen.pincode,
        latitude: chosen.latitude ?? undefined,
        longitude: chosen.longitude ?? undefined,
        city: chosen.city,
        state: chosen.state,
        addressLine: chosen.addressLine,
        savedAddressId: chosen.id,
      });
    } catch (error) {
      if (request !== addressRequest.current) return;
      setAddressError(error instanceof Error ? error.message : 'Unable to load saved addresses.');
      // Without the account's addresses, a location that is not one of them (picked as a guest)
      // must not be used for this account.
      setLocation((current) => (current?.savedAddressId ? current : null));
    } finally {
      if (request === addressRequest.current) setAddressesLoading(false);
    }
  }, [signedIn, selectLocation]);

  useEffect(() => { void refreshAddresses(); }, [refreshAddresses]);
  useEffect(() => { if (signedIn) localStorage.removeItem(STORAGE_KEY); }, [signedIn]);

  // Signing out must not leave the account's address on screen for the next guest.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (wasSignedIn.current && !signedIn) setLocation(null);
    wasSignedIn.current = signedIn;
  }, [signedIn]);

  const saveAddress = useCallback(async (input: Record<string, unknown>) => {
    const response = await fetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to save address.');
    const address = data.address as SavedAddress;
    await refreshAddresses();
    selectLocation({
      pincode: address.pincode, latitude: address.latitude ?? undefined, longitude: address.longitude ?? undefined,
      city: address.city, state: address.state, addressLine: address.addressLine, savedAddressId: address.id,
    });
    return address;
  }, [refreshAddresses, selectLocation]);

  const checkCoverage = useCallback(async (point = location || undefined): Promise<LocationApi> => {
    if (!point?.pincode) throw new Error('Enter a 6-digit pincode to check delivery.');
    const query = new URLSearchParams({ pincode: point.pincode });
    if (typeof point.latitude === 'number' && typeof point.longitude === 'number') {
      query.set('lat', String(point.latitude));
      query.set('lng', String(point.longitude));
    }
    const [sellersResponse, quickResponse] = await Promise.all([
      fetch(`/api/catalog/sellers?${query.toString()}&deliverable=true`),
      fetch(`/api/quick/home?${query.toString()}${point.city ? `&city=${encodeURIComponent(point.city)}` : ''}${point.state ? `&state=${encodeURIComponent(point.state)}` : ''}`),
    ]);
    const [sellerData, quickData] = await Promise.all([sellersResponse.json(), quickResponse.json()]);
    if (!sellersResponse.ok) throw new Error(sellerData.error || 'Unable to check delivery coverage.');
    return {
      serviceable: Boolean(quickData.serviceable) || (sellerData.sellers || []).length > 0,
      reason: quickData.reason,
      quickStoreId: quickData.serviceable ? quickData.store?.id : undefined,
      sellers: sellerData.sellers || [],
    };
  }, [location]);

  const getCurrentCoordinates = useCallback(() => new Promise<Pick<LocationContextValue, 'latitude' | 'longitude'>>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location access is not available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => reject(new Error(error.code === error.PERMISSION_DENIED ? 'Location permission was denied.' : 'Unable to get your current location.')),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }), []);

  const value = useMemo(() => ({ location, savedAddresses, addressesLoading, addressError, selectLocation, refreshAddresses, saveAddress, checkCoverage, getCurrentCoordinates }), [location, savedAddresses, addressesLoading, addressError, selectLocation, refreshAddresses, saveAddress, checkCoverage, getCurrentCoordinates]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};

export function useLocation(): LocationContextType {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocation must be used within a LocationProvider');
  return context;
}
