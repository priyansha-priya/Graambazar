import React from 'react';
import type { ComponentType, SVGProps } from 'react';
import { Tz } from '../ui/TzIcon';

export type CustomerTab = 'HOME' | 'SEARCH' | 'ORDERS' | 'ACCOUNT';

interface CustomerBottomNavProps {
  active: CustomerTab | null;
  activeOrderCount: number;
  signedIn: boolean;
  onSelect: (tab: CustomerTab) => void;
}

/**
 * Phone-only (under 768 px) tab bar for the customer side: Home, Search, Orders, Account.
 * The cart stays on the CartBar above it and in the header.
 */
export const CustomerBottomNav: React.FC<CustomerBottomNavProps> = ({ active, activeOrderCount, signedIn, onSelect }) => {
  const tabs: { id: CustomerTab; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; badge?: number }[] = [
    { id: 'HOME', label: 'Home', icon: Tz.Home },
    { id: 'SEARCH', label: 'Search', icon: Tz.Search },
    { id: 'ORDERS', label: 'Orders', icon: Tz.Orders, badge: activeOrderCount },
    { id: 'ACCOUNT', label: signedIn ? 'Account' : 'Sign in', icon: Tz.Profile },
  ];

  return (
    <nav
      aria-label="Main"
      className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-4">
        {tabs.map(({ id, label, icon: Icon, badge }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={badge ? `${label}, ${badge} active` : undefined}
                className={`flex h-full w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold cursor-pointer select-none [touch-action:manipulation] transition-colors duration-[var(--tz-dur-fast)] ${
                  isActive ? 'text-brand-ink' : 'text-ink-muted active:text-ink'
                }`}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" strokeWidth={isActive ? 2.5 : 2.1} aria-hidden="true" />
                  {badge ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-3 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-xs font-bold leading-none tabular-nums text-on-accent"
                    >
                      {badge > 9 ? '9+' : badge}
                    </span>
                  ) : null}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
