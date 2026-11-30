import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LocationContextValue } from '../../contexts/LocationContext';
import { requestCartQuote } from './cartApi';
import type { CartQuote, VerticalCart } from './cartTypes';

/**
 * Keeps a server quote for the cart up to date: re-quotes (debounced) whenever the lines,
 * delivery mode, shop or location change, and cancels the previous request.
 */
export function useCartQuote(cart: VerticalCart | undefined, location: LocationContextValue | null) {
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  // Only what changes the price: not display labels or timestamps.
  const signature = useMemo(
    () =>
      cart
        ? JSON.stringify([
            cart.shop.id,
            cart.fulfilmentMode,
            cart.lines.map((l) => [l.productId, l.variantId, l.optionItemIds, l.quantity]),
            location && [location.pincode, location.latitude, location.longitude, location.city, location.state],
          ])
        : '',
    [cart, location]
  );

  useEffect(() => {
    if (!cart || !cart.lines.length) {
      setQuote(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      requestCartQuote(cart, location, controller.signal)
        .then((next) => setQuote(next))
        .catch((err) => {
          if (controller.signal.aborted) return;
          setQuote(null);
          setError(err instanceof Error ? err.message : 'Unable to price your cart.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // `signature` captures every input that changes the price, so `cart` / `location` are not deps.
  }, [signature, reloadKey]);

  return { quote, loading, error, retry };
}
