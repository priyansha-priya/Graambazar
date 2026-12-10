import React, { useState } from 'react';
import { Bike } from 'lucide-react';
import type { Order } from '../../../types/order';
import { useAdmin } from '../../../contexts/AdminContext';
import { useAdminFleet } from '../queries/useAdminOps';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';

interface AssignRiderPanelProps {
  order: Order;
  /** Resolves true when the server saved it (the order and fleet lists reload). */
  onAssignRider: (orderNumber: string, deliveryPartnerId: string | null) => Promise<boolean>;
}

/**
 * Admin: give an unfinished delivery order to a platform rider, or take it back. Only riders the server can
 * accept are offered (online or on a delivery); riders with the Rider app linked come first. The server checks
 * everything again (POST /api/admin/orders/:orderNumber/assign-rider).
 */
export const AssignRiderPanel: React.FC<AssignRiderPanelProps> = ({ order, onAssignRider }) => {
  const { deliveryPartners } = useAdminFleet();
  const { lastApiError } = useAdmin();
  const [riderId, setRiderId] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const riders = deliveryPartners
    .filter((d) => (d.status === 'AVAILABLE' || d.status === 'ON_DELIVERY') && d.id !== order.deliverer?.riderId)
    .sort((a, b) => Number(b.appAccountLinked) - Number(a.appAccountLinked) || a.name.localeCompare(b.name));
  const heldByRider = order.deliverer?.kind === 'RIDER';

  const save = async (id: string | null) => {
    setSaving(true);
    setFailed(false);
    const ok = await onAssignRider(order.orderNumber, id);
    setSaving(false);
    if (ok) setRiderId('');
    else setFailed(true);
  };

  return (
    <div className="rounded-xl border border-line bg-page p-2.5 space-y-2 text-xs">
      <p className="font-bold text-ink inline-flex items-center gap-1.5">
        <Bike className="w-3.5 h-3.5 text-brand-ink" />
        {heldByRider ? 'Change rider' : 'Assign a Tazgo rider'}
      </p>
      {order.deliverer?.kind === 'SHOP_RUNNER' && (
        <p className="text-ink-muted">Assigning a rider replaces the shop's runner, {order.deliverer.name}.</p>
      )}
      {riders.length === 0 ? (
        <p className="text-ink-muted">No rider is online right now.</p>
      ) : (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (riderId) void save(riderId);
          }}
        >
          <div className="min-w-0 flex-1 basis-48">
            <Select
              label="Rider"
              value={riderId}
              onChange={(e) => setRiderId(e.target.value)}
              placeholder="Choose a rider"
              options={riders.map((d) => ({
                value: d.id,
                label: `${d.name}${d.status === 'ON_DELIVERY' ? ' (on a delivery)' : ''}${d.appAccountLinked ? '' : ' (no app)'}`,
              }))}
            />
          </div>
          <Button variant="primary" size="sm" type="submit" isLoading={saving} disabled={!riderId}>
            Assign
          </Button>
        </form>
      )}
      {heldByRider && (
        <Button variant="ghost" size="sm" type="button" disabled={saving} onClick={() => void save(null)}>
          Take back from {order.deliverer!.name}
        </Button>
      )}
      {failed && (
        <p role="alert" className="text-error-ink bg-error-soft border border-error-line rounded-xl px-3 py-2">
          {lastApiError || 'Could not assign the rider. Please try again.'}
        </p>
      )}
    </div>
  );
};
