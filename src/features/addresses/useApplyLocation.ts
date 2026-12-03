import { useCallback, useState } from 'react';
import { useCart } from '../../contexts/CartContext';
import { type LocationContextValue, useLocation } from '../../contexts/LocationContext';

/**
 * Changes the delivery location after checking coverage. Carts whose shop cannot deliver to the
 * new place (pickup carts excepted) are listed and, if the customer agrees, cleared; otherwise the
 * location stays as it was. Resolves true when the location was changed.
 */
export function useApplyLocation() {
  const { checkCoverage, selectLocation } = useLocation();
  const { carts, clearCart } = useCart();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('');

  const applyLocation = useCallback(async (next: LocationContextValue): Promise<boolean> => {
    setChecking(true);
    setMessage('Checking delivery to this pincode…');
    try {
      const coverage = await checkCoverage(next);
      const uncovered = Object.values(carts).filter((cart) => {
        if (cart.vertical.kind === 'QUICK') return coverage.quickStoreId !== cart.shop.id;
        if (cart.fulfilmentMode === 'PICKUP') return false;
        return !coverage.sellers?.some((candidate) => candidate.id === cart.shop.id && candidate.delivery?.available);
      });
      if (uncovered.length) {
        const names = uncovered.map((cart) => `${cart.vertical.name} (${cart.shop.name})`).join(', ');
        if (!window.confirm(`These carts cannot be delivered to ${next.pincode}: ${names}. Clear them and change location?`)) {
          setMessage('Location not changed.');
          return false;
        }
        for (const cart of uncovered) clearCart(cart.vertical.id);
      }
      selectLocation(next);
      setMessage(coverage.serviceable ? '' : coverage.reason || 'No shop delivers to this pincode yet.');
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to check delivery to this pincode.');
      return false;
    } finally {
      setChecking(false);
    }
  }, [carts, checkCoverage, clearCart, selectLocation]);

  return { applyLocation, checking, message, setMessage };
}
