import React from 'react';
import { VolumeX, Volume2 } from 'lucide-react';
import { Tz } from '../../../components/ui/TzIcon';
import { Button } from '../../../components/ui/Button';
import { useSellerOrders } from '../../../contexts/SellerOrdersContext';

/**
 * Top of every Partner page: new orders that are ringing (View / Mute), or, while the browser still
 * blocks sound, a button that turns the order sound on.
 */
export const OrderAlertBanner: React.FC<{ onOpenOrders: () => void; onOrdersPage: boolean }> = ({ onOpenOrders, onOrdersPage }) => {
  const { ringingCount, muteRinging, soundLocked, testSound } = useSellerOrders();

  if (ringingCount > 0) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand bg-brand-soft px-4 py-3">
        <Tz.Notifications className="h-5 w-5 shrink-0 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm font-bold text-ink">
          {ringingCount === 1 ? 'New order waiting' : `${ringingCount} new orders waiting`}
          <span className="block text-xs font-medium text-ink-muted">Accept or reject to stop the ring.</span>
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={muteRinging}>
            <VolumeX className="h-4 w-4" aria-hidden="true" /> Mute
          </Button>
          {!onOrdersPage && (
            <Button variant="primary" size="sm" onClick={onOpenOrders}>
              View
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (soundLocked) {
    return (
      <button
        type="button"
        onClick={testSound}
        className="flex min-h-11 w-full items-center gap-2 rounded-2xl border border-line bg-card px-4 py-2 text-left text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
      >
        <Volume2 className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
        Tap to turn on order sound
      </button>
    );
  }

  return null;
};
