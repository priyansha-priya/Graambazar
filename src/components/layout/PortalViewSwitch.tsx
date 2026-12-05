import React from 'react';
import { Shield, ShoppingBag, Store } from 'lucide-react';
import type { UserPortalRole } from '../../routing/routes';

const VIEWS: Array<{ role: UserPortalRole; label: string; icon: React.ReactNode }> = [
  { role: 'CUSTOMER', label: 'Customer View', icon: <ShoppingBag className="w-4 h-4 shrink-0" /> },
  { role: 'SELLER', label: 'Partner View', icon: <Store className="w-4 h-4 shrink-0" /> },
  { role: 'ADMIN', label: 'Admin View', icon: <Shield className="w-4 h-4 shrink-0" /> },
];

/**
 * Super admin only: switches between the customer, partner and admin areas. Shown at the bottom of
 * each side menu; nobody else is given one.
 */
export const PortalViewSwitch: React.FC<{
  active: UserPortalRole;
  onSelect: (role: UserPortalRole) => void;
  /** Dark sidebars (partner, admin) or the light customer drawer. */
  tone?: 'dark' | 'light';
  /** Collapsed sidebar: icons only. */
  collapsed?: boolean;
}> = ({ active, onSelect, tone = 'dark', collapsed = false }) => {
  const dark = tone === 'dark';
  return (
    <div role="group" aria-label="Switch view" className="space-y-1">
      {!collapsed && (
        <p className={`px-1 text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-ink-subtle'}`}>
          Switch view
        </p>
      )}
      {VIEWS.map(({ role, label, icon }) => {
        const selected = role === active;
        return (
          <button
            key={role}
            type="button"
            onClick={() => onSelect(role)}
            aria-current={selected ? 'page' : undefined}
            title={collapsed ? label : undefined}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              collapsed ? 'justify-center px-2' : ''
            } ${
              selected
                ? 'bg-brand text-white'
                : dark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-ink-muted hover:bg-page hover:text-ink'
            }`}
          >
            {icon}
            {!collapsed && <span className="truncate">{label}</span>}
          </button>
        );
      })}
    </div>
  );
};
