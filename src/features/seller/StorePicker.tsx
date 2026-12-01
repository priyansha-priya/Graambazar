import React from 'react';
import { PauseCircle } from 'lucide-react';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';

/** The seller portal's store choice (shared by orders, products and stock). */
export const StorePicker: React.FC<{ caption: string }> = ({ caption }) => {
  const { stores, store, selectStore } = useSellerOrders();
  if (!store) return null;
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{caption}</p>
      {stores.length > 1 ? (
        <label className="mt-1 block">
          <span className="sr-only">Store</span>
          <select
            value={store.id}
            onChange={(event) => selectStore(event.target.value)}
            className="max-w-full rounded-lg border border-line bg-card px-2 py-1.5 text-base font-bold text-ink"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.city}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <h1 className="truncate text-lg font-bold text-ink">{store.name}</h1>
      )}
      {store.isPaused && (
        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-warning-ink">
          <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" /> Paused: customers cannot order right now
        </p>
      )}
    </div>
  );
};
