import type { LocationContextValue } from '../../contexts/LocationContext';
import type { PublicShop, PublicVertical } from '../../types/verticals';

/** `pincode` plus coordinates when known, for the public catalog endpoints. */
export function locationQuery(location: LocationContextValue | null): URLSearchParams {
  const params = new URLSearchParams();
  if (!location?.pincode) return params;
  params.set('pincode', location.pincode);
  if (typeof location.latitude === 'number' && typeof location.longitude === 'number') {
    params.set('lat', String(location.latitude));
    params.set('lng', String(location.longitude));
  }
  return params;
}

async function getJson<T>(url: string, signal: AbortSignal, fallbackError: string): Promise<T> {
  const response = await fetch(url, { signal });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || fallbackError);
  return data;
}

export async function fetchVerticals(
  location: LocationContextValue | null,
  signal: AbortSignal
): Promise<PublicVertical[]> {
  const query = locationQuery(location).toString();
  const data = await getJson<{ verticals?: PublicVertical[] }>(
    `/api/catalog/verticals${query ? `?${query}` : ''}`,
    signal,
    'Unable to load sections right now.'
  );
  return data.verticals ?? [];
}

export async function fetchVerticalShops(
  location: LocationContextValue,
  verticalId: string,
  signal: AbortSignal
): Promise<PublicShop[]> {
  const params = locationQuery(location);
  params.set('deliverable', 'true');
  params.set('vertical', verticalId);
  const data = await getJson<{ sellers?: PublicShop[] }>(
    `/api/catalog/sellers?${params.toString()}`,
    signal,
    'Unable to load shops right now.'
  );
  return data.sellers ?? [];
}

export const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';
