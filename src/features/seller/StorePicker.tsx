import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, PauseCircle, Search } from 'lucide-react';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import type { ManagedStore } from '../../types/sellerOrders';
import { Modal } from '../../components/ui/Modal';

/** A short list stays a plain select; past this (an admin sees every store) the searchable chooser opens instead. */
const PLAIN_SELECT_MAX = 6;

const verticalOf = (s: ManagedStore) => s.primaryVerticalName ?? s.verticals[0] ?? 'Other';

/** The seller portal's store choice (shared by orders, products and stock). */
export const StorePicker: React.FC<{ caption: string }> = ({ caption }) => {
  const { stores, store, selectStore } = useSellerOrders();
  const [open, setOpen] = useState(false);
  if (!store) return null;
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{caption}</p>
      {stores.length > PLAIN_SELECT_MAX ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="mt-1 flex max-w-full cursor-pointer items-center gap-2 rounded-xl border border-line bg-card px-2 py-1.5 text-left text-base font-bold text-ink active:scale-[0.98] transition-transform"
        >
          <span className="truncate">
            {store.name} · {store.city}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="sr-only">, change store</span>
        </button>
      ) : stores.length > 1 ? (
        <label className="mt-1 block">
          <span className="sr-only">Store</span>
          <select
            value={store.id}
            onChange={(event) => selectStore(event.target.value)}
            className="max-w-full rounded-xl border border-line bg-card px-2 py-1.5 text-base font-bold text-ink"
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
      {open && (
        <StoreChooser
          stores={stores}
          currentId={store.id}
          onPick={(id) => {
            selectStore(id);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
};

/** Search by name, area, city or pincode, and narrow by vertical; the list is filtered on this device. */
const StoreChooser: React.FC<{ stores: ManagedStore[]; currentId: string; onPick: (id: string) => void; onClose: () => void }> = ({
  stores,
  currentId,
  onPick,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [vertical, setVertical] = useState('ALL');
  const verticals = useMemo(() => [...new Set(stores.map(verticalOf))].sort(), [stores]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stores.filter(
      (s) =>
        (vertical === 'ALL' || verticalOf(s) === vertical) &&
        (!q || [s.name, s.city, s.locality ?? '', s.pincode, s.addressLine].some((v) => v.toLowerCase().includes(q)))
    );
  }, [stores, query, vertical]);
  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={vertical === id}
      onClick={() => setVertical(id)}
      className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold ${
        vertical === id ? 'border-accent bg-accent text-on-accent' : 'border-line bg-card text-ink'
      }`}
    >
      {label}
    </button>
  );

  return (
    <Modal isOpen onClose={onClose} title="Choose a store" description={`${stores.length} stores`} mobileSheet>
      <label className="relative block">
        <span className="sr-only">Search stores</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, area, city or pincode"
          autoFocus
          className="h-11 w-full rounded-xl border border-line bg-card pl-9 pr-3 text-base text-ink placeholder:text-ink-subtle"
        />
      </label>
      {verticals.length > 1 && (
        <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Vertical">
          {chip('ALL', 'All')}
          {verticals.map((v) => chip(v, v))}
        </div>
      )}
      <p className="mt-3 text-xs text-ink-muted" aria-live="polite">
        {shown.length === stores.length ? `${stores.length} stores` : `${shown.length} of ${stores.length} stores`}
      </p>
      <ul className="mt-2 max-h-[55dvh] space-y-2 overflow-y-auto overscroll-contain">
        {shown.map((s) => {
          const current = s.id === currentId;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onPick(s.id)}
                aria-current={current || undefined}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left ${
                  current ? 'border-accent bg-accent/10' : 'border-line bg-card hover:bg-surface-muted'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{s.name}</span>
                  <span className="block truncate text-sm text-ink-muted">
                    {[s.locality, s.city, s.pincode].filter(Boolean).join(', ')} · {verticalOf(s)}
                  </span>
                  {s.isPaused && <span className="mt-0.5 block text-xs font-semibold text-warning-ink">Paused</span>}
                </span>
                {current && <Check className="h-5 w-5 shrink-0 text-accent" aria-label="Current store" />}
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="rounded-xl border border-line p-4 text-center text-sm text-ink-muted">No store matches. Try another name or pincode.</li>}
      </ul>
    </Modal>
  );
};
