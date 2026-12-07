import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Tz } from '../../components/ui/TzIcon';
import { formatLocation, type LocationContextValue } from '../../contexts/LocationContext';

interface DeliveryHeaderProps {
  location: LocationContextValue;
  onChooseLocation: () => void;
}

/** One-line "Deliver to …" bar at the top of every home tab; tap to change the address. */
export const DeliveryHeader: React.FC<DeliveryHeaderProps> = ({ location, onChooseLocation }) => (
  <button
    type="button"
    onClick={onChooseLocation}
    className="flex min-h-11 w-full max-w-full items-center gap-2 text-left text-sm cursor-pointer"
  >
    <Tz.Location className="h-4 w-4 text-brand-ink" />
    <span className="shrink-0 text-ink-muted">Deliver to</span>
    <span className="min-w-0 truncate font-semibold text-ink">{formatLocation(location, 'short')}</span>
    <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
    <span className="sr-only">, change delivery address</span>
  </button>
);
