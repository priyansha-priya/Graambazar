import React from 'react';
import { ClipboardList, LayoutDashboard, SlidersHorizontal } from 'lucide-react';
import { useSellerOrders } from '../../../contexts/SellerOrdersContext';
import type { SellerViewType } from '../../../components/layout/SellerSidebar';
import { usePauseStore } from './usePauseStore';

/**
 * Phones only: the partner's quick tasks one tap away (DESIGN.md "Laptop first, a few phone tasks"):
 * Live Orders with the new-order count, Stock, Today (the dashboard) and the store's open / paused
 * switch. Everything else stays in the menu. The switch uses the shared pause flow (asks first).
 */
export const PartnerPhoneBar: React.FC<{
  currentView: SellerViewType;
  onSelectView: (view: SellerViewType) => void;
}> = ({ currentView, onSelectView }) => {
  const { newOrderCount } = useSellerOrders();
  const { store, pausing, toggle, error, dialog } = usePauseStore();

  if (!store) return null;

  const tab = (view: SellerViewType, label: string, icon: React.ReactNode, badge?: number) => {
    const active = currentView === view;
    return (
      <button
        type="button"
        onClick={() => onSelectView(view)}
        aria-current={active ? 'page' : undefined}
        aria-label={badge ? `${label}, ${badge} new` : label}
        className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors cursor-pointer ${
          active ? 'text-brand-ink font-semibold' : 'text-ink-muted font-medium'
        }`}
      >
        <span className="relative">
          {icon}
          {badge ? (
            <span className="absolute -top-1.5 -right-3 min-w-5 h-5 px-1 rounded-full bg-error-fill text-on-inverse text-xs font-semibold leading-5 text-center tabular-nums">
              {badge}
            </span>
          ) : null}
        </span>
        {label}
      </button>
    );
  };

  return (
    <>
      <nav
        aria-label="Partner quick tasks"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]"
      >
        {error && (
          <p role="alert" className="px-4 pt-2 text-xs font-semibold text-error-ink">
            {error}
          </p>
        )}
        <div className="grid grid-cols-4">
          {tab('TERMINAL', 'Orders', <ClipboardList className="h-5 w-5" />, newOrderCount)}
          {tab('INVENTORY', 'Stock', <SlidersHorizontal className="h-5 w-5" />)}
          {tab('DASHBOARD', 'Today', <LayoutDashboard className="h-5 w-5" />)}
          <button
            type="button"
            role="switch"
            aria-checked={!store.isPaused}
            aria-label="Store open"
            onClick={toggle}
            disabled={pausing}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer disabled:opacity-60"
          >
            <span
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-[var(--tz-dur-fast)] ${
                store.isPaused ? 'bg-line-strong' : 'bg-success-fill'
              }`}
              aria-hidden="true"
            >
              <span
                className={`h-4 w-4 rounded-full bg-card shadow-xs transition-[translate] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] ${
                  store.isPaused ? 'translate-x-0' : 'translate-x-4'
                }`}
              />
            </span>
            <span aria-hidden="true" className={store.isPaused ? 'text-ink-muted' : 'text-success-ink font-semibold'}>
              {store.isPaused ? 'Paused' : 'Open'}
            </span>
          </button>
        </div>
      </nav>
      {dialog}
    </>
  );
};
