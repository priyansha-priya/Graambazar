import React from 'react';
import { Shield, ShoppingBag, Store } from 'lucide-react';
import type { UserPortalRole } from '../../routing/routes';

const VIEWS: Array<{ role: UserPortalRole; label: string; short: string; icon: React.ReactNode }> = [
  { role: 'CUSTOMER', label: 'Customer View', short: 'Customer', icon: <ShoppingBag className="w-4 h-4 shrink-0" /> },
  { role: 'SELLER', label: 'Partner View', short: 'Partner', icon: <Store className="w-4 h-4 shrink-0" /> },
  { role: 'ADMIN', label: 'Admin View', short: 'Admin', icon: <Shield className="w-4 h-4 shrink-0" /> },
];

/**
 * Super admin only: switches between the customer, partner and admin areas. Shown at the bottom of
 * each side menu; nobody else is given one. One segmented row (a column of icons when the sidebar is
 * collapsed), same semantic colours in every menu, light and dark.
 */
export const PortalViewSwitch: React.FC<{
  active: UserPortalRole;
  onSelect: (role: UserPortalRole) => void;
  /** Collapsed sidebar: icons only. */
  collapsed?: boolean;
}> = ({ active, onSelect, collapsed = false }) => (
  <div
    role="group"
    aria-label="Switch view"
    className={collapsed ? 'space-y-0.5' : 'grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-muted'}
  >
    {VIEWS.map(({ role, label, short, icon }) => {
      const selected = role === active;
      return (
        <button
          key={role}
          type="button"
          onClick={() => onSelect(role)}
          aria-current={selected ? 'page' : undefined}
          aria-label={label}
          title={label}
          className={`flex items-center justify-center rounded-lg min-h-9 pointer-coarse:min-h-11 transition-colors cursor-pointer ${
            collapsed ? 'w-full' : 'flex-col gap-0.5 py-1 text-xs'
          } ${
            selected
              ? 'bg-card text-brand-ink font-semibold shadow-xs'
              : 'text-ink-muted hover:text-ink font-medium'
          }`}
        >
          {icon}
          {!collapsed && <span className="truncate">{short}</span>}
        </button>
      );
    })}
  </div>
);
