import React from 'react';
import { MapPin, ShoppingCart } from 'lucide-react';
import { formatLocation, type LocationContextValue } from '../../contexts/LocationContext';

interface DeliveryHeaderProps {
  location: LocationContextValue;
  onChooseLocation: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

/** Top bar of every home tab: where we deliver (tap to change) and the tab's cart. */
export const DeliveryHeader: React.FC<DeliveryHeaderProps> = ({ location, onChooseLocation, cartCount, onOpenCart }) => (
  <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
    <div className="min-w-0">
      <p className="text-xs uppercase tracking-wide text-ink-muted">Delivering to</p>
      <button type="button" onClick={onChooseLocation} className="mt-1 flex max-w-full items-center gap-1 text-sm font-semibold text-ink cursor-pointer">
        <MapPin className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
        <span className="truncate">{formatLocation(location, 'short')}</span>
      </button>
    </div>
    <button
      type="button"
      onClick={onOpenCart}
      className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-on-brand hover:bg-brand-hover cursor-pointer"
    >
      <ShoppingCart className="mr-2 inline h-4 w-4" aria-hidden="true" />
      Cart ({cartCount})
    </button>
  </header>
);
