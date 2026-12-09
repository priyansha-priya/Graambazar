/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  UtensilsCrossed,
  SlidersHorizontal,
  Power,
  Volume2,
  VolumeX,
  BarChart3,
} from 'lucide-react';
import { Tz } from '../ui/TzIcon';
import { BrandLogo } from '../ui/BrandLogo';
import { PortalViewSwitch } from './PortalViewSwitch';
import { PortalSidebarFrame, SidebarGroupLabel, SidebarItem } from './PortalSidebarFrame';
import type { UserPortalRole } from '../../routing/routes';
import { useSeller } from '../../contexts/SellerContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { sellerOrderGroup } from '../../types/sellerOrders';
import { useSafety } from '../../contexts/SafetyContext';
import { usePauseStore } from '../../features/seller/components/usePauseStore';

export type SellerViewType =
  | 'DASHBOARD'
  | 'ANALYTICS'
  | 'TERMINAL'
  | 'DISPATCH'
  | 'CATALOG'
  | 'INVENTORY'
  | 'UDHARI'
  | 'SAFETY_QUALITY'
  | 'SETTINGS';

interface SellerSidebarProps {
  currentView: SellerViewType;
  onSelectView: (view: SellerViewType) => void;
  onOpenAllSections?: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  /** Super admin only: the Customer / Partner / Admin View switch at the bottom. */
  onSwitchPortal?: (role: UserPortalRole) => void;
}

interface SellerMenuItem {
  id: SellerViewType;
  label: string;
  hindiLabel: string;
  icon: React.ReactNode;
  badge?: number;
  badgeVariant?: 'danger' | 'warning' | 'primary';
}

interface SellerMenuGroup {
  groupName: string;
  items: SellerMenuItem[];
}

export const SellerSidebar: React.FC<SellerSidebarProps> = ({
  currentView,
  onSelectView,
  onOpenAllSections,
  isMobileOpen = false,
  onMobileClose,
  onSwitchPortal,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const { isBuzzerEnabled, toggleBuzzer } = useSeller();
  const { orders: storeOrders, testSound } = useSellerOrders();
  const { store, pausing, toggle: togglePause, error: pauseError, dialog: pauseDialog } = usePauseStore();
  const { getSellerMetrics } = useSafety();

  // The signed-in user's real store (SellerOrdersContext); no store = nothing to switch.
  const isStoreOpen = Boolean(store && !store.isPaused);
  const safetyActionRequired = store ? getSellerMetrics(store.id).badgeLevel === 'ACTION_REQUIRED' : false;

  // The real store's new and in-progress orders.
  const pendingCount = storeOrders.filter((o) => ['NEW', 'IN_PROGRESS'].includes(sellerOrderGroup(o.status))).length;

  const menuGroups: SellerMenuGroup[] = [
    {
      groupName: 'Overview & Insights',
      items: [
        {
          id: 'DASHBOARD',
          label: 'Store Dashboard',
          hindiLabel: 'दुकान डैशबोर्ड',
          icon: <Tz.Home className="w-4 h-4" />,
        },
        {
          id: 'ANALYTICS',
          label: 'Store Analytics',
          hindiLabel: 'दुकान एनालिटिक्स व रिपोर्ट',
          icon: <BarChart3 className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      groupName: 'Orders & Fulfillment',
      items: [
        {
          id: 'TERMINAL',
          label: 'Live Orders',
          hindiLabel: 'लाइव आर्डर टर्मिनल',
          icon: <Tz.Orders className="w-4 h-4" />,
          badge: pendingCount,
          badgeVariant: 'danger',
        },
        {
          id: 'DISPATCH',
          label: 'In-House Delivery Fleet',
          hindiLabel: 'डिलीवरी रनर व डिस्पैच',
          icon: <Tz.TrackOrder className="w-4 h-4" />,
        },
      ],
    },
    {
      groupName: 'Catalog & Inventory',
      items: [
        {
          id: 'CATALOG',
          label: 'Menu & Products',
          hindiLabel: 'मेन्यू व प्रोडक्ट जोड़ें',
          icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'INVENTORY',
          label: 'Inventory & Stock',
          hindiLabel: 'इन्वेंटरी, स्टॉक व बल्क अपडेट',
          icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      groupName: 'Compliance & Settings',
      items: [
        {
          id: 'SAFETY_QUALITY',
          label: 'Safety, Quality & Exam',
          hindiLabel: 'सुरक्षा, गुणवत्ता व परीक्षा',
          icon: <Tz.Security className="w-4 h-4" />,
          badge: safetyActionRequired ? 1 : undefined,
          badgeVariant: 'danger',
        },
        {
          id: 'SETTINGS',
          label: 'Store Settings',
          hindiLabel: 'दुकान सेटिंग्स',
          icon: <Tz.Settings className="w-4 h-4" />,
        },
      ],
    },
  ];

  return (
    <>
      <PortalSidebarFrame
        label="Partner menu"
        collapsed={isCollapsed}
        onToggleCollapsed={() => setIsCollapsed((c) => !c)}
        isMobileOpen={isMobileOpen}
        onMobileClose={onMobileClose}
        header={({ collapsed }) => (
          <>
            <BrandLogo variant="mark" size={36} alt="" />
            {!collapsed && (
              <div className="min-w-0 text-left">
                <h2 className="font-bold text-ink text-sm truncate">{store ? store.name : 'No store yet'}</h2>
                {store?.primaryVerticalName && (
                  <span className="text-xs font-medium text-ink-muted block truncate">{store.primaryVerticalName}</span>
                )}
              </div>
            )}
          </>
        )}
        top={({ collapsed }) =>
          collapsed ? null : (
            <div className="px-3 py-3 border-b border-line space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${isStoreOpen ? 'bg-success-fill' : 'bg-ink-subtle'}`}
                  />
                  <span className="text-sm font-semibold text-ink truncate">
                    {!store ? 'No store linked' : isStoreOpen ? 'Accepting orders' : 'Store paused'}
                  </span>
                </div>
                {store && (
                  <button
                    type="button"
                    onClick={togglePause}
                    disabled={pausing}
                    className="inline-flex items-center gap-1.5 h-9 pointer-coarse:h-11 px-3 rounded-full border border-line-strong text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    aria-label={isStoreOpen ? 'Pause store' : 'Resume store'}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {isStoreOpen ? 'Pause' : 'Resume'}
                  </button>
                )}
              </div>
              {pauseError && (
                <p role="alert" className="text-xs font-semibold text-error-ink">
                  {pauseError}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="flex-1">Order buzzer</span>
                {isBuzzerEnabled && (
                  <button
                    type="button"
                    onClick={testSound}
                    className="h-9 pointer-coarse:h-11 px-2 rounded-full font-semibold text-brand-ink hover:bg-surface-muted transition-colors cursor-pointer"
                  >
                    Test
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleBuzzer}
                  aria-pressed={isBuzzerEnabled}
                  className="inline-flex items-center gap-1 h-9 pointer-coarse:h-11 px-2 -mr-2 rounded-full font-semibold hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  {isBuzzerEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-success-ink" />
                      <span className="text-success-ink">On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-ink-subtle" />
                      <span className="text-ink-subtle">Muted</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        }
        footer={({ collapsed }) => (
          <>
            {onSwitchPortal && (
              <PortalViewSwitch
                active="SELLER"
                collapsed={collapsed}
                onSelect={(role) => {
                  onMobileClose?.();
                  onSwitchPortal(role);
                }}
              />
            )}
            {onOpenAllSections && (
              <SidebarItem
                icon={<Tz.Categories className="w-4 h-4" />}
                label="All Sections Menu"
                active={false}
                collapsed={collapsed}
                onClick={() => {
                  onMobileClose?.();
                  onOpenAllSections();
                }}
              />
            )}
          </>
        )}
      >
        {({ collapsed }) =>
          menuGroups.map((group) => (
            <div key={group.groupName} className="space-y-0.5">
              <SidebarGroupLabel collapsed={collapsed}>{group.groupName}</SidebarGroupLabel>
              {group.items.map((item) => (
                <SidebarItem
                  key={item.id}
                  icon={item.icon}
                  label={item.label}
                  hindiLabel={item.hindiLabel}
                  active={currentView === item.id}
                  collapsed={collapsed}
                  badge={item.badge}
                  badgeTone={item.badgeVariant}
                  onClick={() => {
                    onSelectView(item.id);
                    onMobileClose?.();
                  }}
                />
              ))}
            </div>
          ))
        }
      </PortalSidebarFrame>
      {pauseDialog}
    </>
  );
};
