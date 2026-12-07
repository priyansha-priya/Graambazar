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

/** GET /api/location/reverse: the pincode, city and state at a point (Google, looked up on the server). */
export interface CurrentPlace {
  pincode: string;
  city: string;
  state: string;
  /** Neighbourhood when known, else ''. */
  area: string;
  latitude: number;
  longitude: number;
}

interface LocationApi {
  serviceable: boolean;
  reason?: string;
  quickStoreId?: string;
  sellers?: Array<{ id: string; name: string; delivery?: SellerDeliveryCoverage }>;
}

/** Fields of POST /api/addresses (PATCH /api/addresses/:id takes any subset). */
export interface AddressInput {
  recipientName: string;
  recipientPhone: string;
  addressLine: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  addressLabel: SavedAddress['addressLabel'];
  latitude?: number;
  longitude?: number;
}

interface LocationContextType {
  location: LocationContextValue | null;
  savedAddresses: SavedAddress[];
  addressesLoading: boolean;
  addressError: string | null;
  /**
   * True after sign-in when the account has several addresses and none is the default: the app
   * asks the customer to choose one (or check a pincode) instead of guessing.
   */
  needsAddressChoice: boolean;
  dismissAddressChoice: () => void;
  selectLocation: (next: LocationContextValue) => void;
  /** Reloads the account's addresses and selects the default one. */
  refreshAddresses: () => Promise<void>;
  /** Reloads the address list only (e.g. when a picker opens); the selection stays as it is. */
  syncAddresses: () => Promise<void>;
  /** POST /api/addresses; returns the new address (not yet selected). */
  saveAddress: (input: AddressInput) => Promise<SavedAddress>;
  /** PATCH /api/addresses/:id; the current location follows when it is this address. */
  updateAddress: (id: string, input: Partial<AddressInput>) => Promise<SavedAddress>;
  /** DELETE /api/addresses/:id; a deleted current address leaves no location selected. */
  deleteAddress: (id: string) => Promise<void>;
  /** PATCH /api/addresses/:id/default: the chosen address is selected again at the next sign-in. */
  setDefaultAddress: (id: string) => Promise<void>;
  checkCoverage: (point?: LocationContextValue) => Promise<LocationApi>;
  getCurrentCoordinates: () => Promise<Pick<LocationContextValue, 'latitude' | 'longitude'>>;
  /** Pincode, city and state at a point; rejects with a message to show (no pincode, outside India, …). */
  lookupPlace: (latitude: number, longitude: number) => Promise<CurrentPlace>;
  /** The browser's position, then lookupPlace. */
  locateMe: () => Promise<CurrentPlace>;
}

/** The location a saved address stands for (it carries `savedAddressId`). */
export function addressToLocation(address: SavedAddress): LocationContextValue {
  return {
    pincode: address.pincode,
    latitude: address.latitude ?? undefined,
    longitude: address.longitude ?? undefined,
    city: address.city,
    state: address.state,
    addressLine: address.addressLine,
    savedAddressId: address.id,
  };
}

async function readJson(response: Response, fallback: string) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || fallback);
  return data as Record<string, unknown>;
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

function readStoredLocation(key: string): LocationContextValue | null {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as LocationContextValue : null;
  } catch {
    return null;
  }
}

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser } = useAuth();
  const signedIn = Boolean(authUser);
  // A signed-in account's last typed pincode (not a saved address), kept per account so a reload
  // keeps it and no other account or guest on this device ever gets it.
  const accountKey = authUser ? `${STORAGE_KEY}.account.${authUser.uid}` : null;
  const [location, setLocation] = useState<LocationContextValue | null>(() => readStoredLocation(STORAGE_KEY));
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [needsAddressChoice, setNeedsAddressChoice] = useState(false);
  // The current location for callbacks that must not re-run when it changes.
  const locationRef = useRef(location);
  locationRef.current = location;
  const dismissAddressChoice = useCallback(() => setNeedsAddressChoice(false), []);

  const selectLocation = useCallback((next: LocationContextValue) => {
    setLocation(next);
    if (!accountKey) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    if (next.savedAddressId) localStorage.removeItem(accountKey);
    else localStorage.setItem(accountKey, JSON.stringify(next));
  }, [accountKey]);

  // Each load gets a number; a reply that is no longer the latest (the user signed out or another
  // account signed in meanwhile) is ignored, so it can never put an old account's address back.
  const addressRequest = useRef(0);

  const refreshAddresses = useCallback(async () => {
    const request = ++addressRequest.current;
    if (!signedIn) {
      setSavedAddresses([]);
      setAddressError(null);
      setNeedsAddressChoice(false);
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
      // A signed-in customer only ever sees their own addresses: the default one (the last one they
      // chose), their only one, or, with several and no default, none until they choose. The
      // location picked earlier as a guest is never carried over.
      const chosen = addresses.find((address) => address.isDefault) ?? (addresses.length === 1 ? addresses[0] : undefined);
      // Someone who picked a pincode as a guest (and may have filled a cart for it) is not moved to
      // a default address in another pincode without asking: they choose, and the choice goes
      // through the cart check.
      const guest = locationRef.current && !locationRef.current.savedAddressId ? locationRef.current : null;
      const askInstead = Boolean(chosen && guest && guest.pincode !== chosen.pincode);
      // Without a default address, the pincode this account typed last time comes back, unless a
      // guest pincode (and maybe its cart) is in use for another pincode: then the account chooses.
      const stored = !chosen && accountKey ? readStoredLocation(accountKey) : null;
      const remembered = stored && (!guest || guest.pincode === stored.pincode) ? stored : null;
      if (chosen && !askInstead) selectLocation(addressToLocation(chosen));
      else setLocation(askInstead ? null : remembered);
      setNeedsAddressChoice(askInstead || (!chosen && !remembered && (addresses.length > 1 || Boolean(stored))));
    } catch (error) {
      if (request !== addressRequest.current) return;
      setAddressError(error instanceof Error ? error.message : 'Unable to load saved addresses.');
      // Without the account's addresses, a location that is not one of them (picked as a guest)
      // must not be used for this account.
      // The pincode this account typed itself is still its own.
      const stored = accountKey ? readStoredLocation(accountKey) : null;
      setLocation((current) => (current?.savedAddressId ? current : stored));
    } finally {
      if (request === addressRequest.current) setAddressesLoading(false);
    }
  }, [signedIn, accountKey, selectLocation]);

  useEffect(() => { void refreshAddresses(); }, [refreshAddresses]);
  useEffect(() => { if (signedIn) localStorage.removeItem(STORAGE_KEY); }, [signedIn]);

  // Signing out must not leave the account's address on screen for the next guest.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (wasSignedIn.current && !signedIn) setLocation(null);
    wasSignedIn.current = signedIn;
  }, [signedIn]);

  // Address edits keep the list in step with the server's reply without re-selecting a location:
  // only the screen that chose an address decides what is selected.
  const reloadAddressList = useCallback(async () => {
    const data = await readJson(await fetch('/api/addresses'), 'Unable to load saved addresses.');
    setSavedAddresses((data.addresses || []) as SavedAddress[]);
  }, []);

  const saveAddress = useCallback(async (input: AddressInput) => {
    const data = await readJson(
      await fetch('/api/addresses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }),
      'Unable to save address.'
    );
    await reloadAddressList();
    return data.address as SavedAddress;
  }, [reloadAddressList]);

  const updateAddress = useCallback(async (id: string, input: Partial<AddressInput>) => {
    const data = await readJson(
      await fetch(`/api/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }),
      'Unable to update address.'
    );
    const address = data.address as SavedAddress;
    await reloadAddressList();
    // The selected address follows the edit only within the same pincode. A new pincode must go
    // through the cart check (the picker does that); until then the location keeps its pincode and
    // is no longer tied to this address, so checkout asks again instead of mixing the two.
    setLocation((current) => {
      if (current?.savedAddressId !== id) return current;
      return current.pincode === address.pincode ? addressToLocation(address) : { ...current, savedAddressId: undefined };
    });
    return address;
  }, [reloadAddressList]);

  const deleteAddress = useCallback(async (id: string) => {
    await readJson(await fetch(`/api/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }), 'Unable to delete address.');
    await reloadAddressList();
    setLocation((current) => (current?.savedAddressId === id ? null : current));
  }, [reloadAddressList]);

  const setDefaultAddress = useCallback(async (id: string) => {
    await readJson(await fetch(`/api/addresses/${encodeURIComponent(id)}/default`, { method: 'PATCH' }), 'Unable to set the default address.');
    setNeedsAddressChoice(false);
    await reloadAddressList();
  }, [reloadAddressList]);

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
    // The browser's own timeout starts only after permission is given; an unanswered prompt would
    // otherwise wait forever, so the whole request gives up after 20 seconds.
    const giveUp = window.setTimeout(() => reject(new Error('Could not get your location in time.')), 20000);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        window.clearTimeout(giveUp);
        resolve({ latitude: coords.latitude, longitude: coords.longitude });
      },
      (error) => {
        window.clearTimeout(giveUp);
        reject(new Error(error.code === error.PERMISSION_DENIED ? 'Location permission was denied.' : 'Unable to get your current location.'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }), []);

  const lookupPlace = useCallback(async (latitude: number, longitude: number): Promise<CurrentPlace> => {
    const query = new URLSearchParams({ lat: String(latitude), lng: String(longitude) });
    let response: Response;
    try {
      response = await fetch(`/api/location/reverse?${query.toString()}`);
    } catch {
      throw new Error('Could not find your location right now. Enter your pincode instead.');
    }
    const fallback = 'Could not find your location right now. Enter your pincode instead.';
    const data = await readJson(response, fallback);
    const place = data.location as CurrentPlace | undefined;
    if (!place?.pincode) throw new Error(fallback);
    return place;
  }, []);

  const locateMe = useCallback(async (): Promise<CurrentPlace> => {
    const { latitude, longitude } = await getCurrentCoordinates();
    return lookupPlace(latitude as number, longitude as number);
  }, [getCurrentCoordinates, lookupPlace]);

  const value = useMemo(() => ({
    location, savedAddresses, addressesLoading, addressError, needsAddressChoice, dismissAddressChoice,
    selectLocation, refreshAddresses, syncAddresses: reloadAddressList, saveAddress, updateAddress, deleteAddress, setDefaultAddress,
    checkCoverage, getCurrentCoordinates, lookupPlace, locateMe,
  }), [
    location, savedAddresses, addressesLoading, addressError, needsAddressChoice, dismissAddressChoice,
    selectLocation, refreshAddresses, reloadAddressList, saveAddress, updateAddress, deleteAddress, setDefaultAddress,
    checkCoverage, getCurrentCoordinates, lookupPlace, locateMe,
  ]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};

export function useLocation(): LocationContextType {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocation must be used within a LocationProvider');
  return context;
}
