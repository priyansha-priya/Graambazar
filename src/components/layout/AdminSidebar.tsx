/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  Store,
  Percent,
  Grid3X3,
  ChevronDown,
  Building2,
  Sliders,
  Users,
  Database,
  Award,
  Scale,
  Boxes,
  ListPlus,
  PackageCheck,
  Clock,
  BarChart3,
  Image as ImageIcon,
  Star,
  Receipt,
} from 'lucide-react';
import { Tz } from '../ui/TzIcon';
import { PortalViewSwitch } from './PortalViewSwitch';
import { PortalSidebarFrame, SidebarGroupLabel, SidebarItem } from './PortalSidebarFrame';
import type { UserPortalRole } from '../../routing/routes';
import { useAdmin } from '../../contexts/AdminContext';
import { useQuery } from '@tanstack/react-query';
import { adminSellersQuery } from '../../features/admin/queries/adminPartnersQuery';
import { computeSellerSafetyMetrics, useSafety } from '../../contexts/SafetyContext';
import { AdminModuleKey, type MasterSellerRecord } from '../../types/admin';

const NO_SELLERS: MasterSellerRecord[] = [];

export type AdminViewType = AdminModuleKey;

export const MASTER_VIEW_KEYS: AdminViewType[] = [
  'MASTER_CATEGORIES',
  'MASTER_BRANDS',
  'MASTER_UNITS',
  'MASTER_ATTRIBUTES',
  'MASTER_VARIANTS',
  'MASTER_ADDONS',
  'MASTER_AVAILABILITY',
];

interface AdminSidebarProps {
  currentView: AdminViewType;
  onSelectView: (view: AdminViewType) => void;
  onOpenAllSections?: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  /** Super admin only: the Customer / Partner / Admin View switch at the bottom. */
  onSwitchPortal?: (role: UserPortalRole) => void;
}

interface MenuItem {
  id: AdminViewType;
  label: string;
  hindiLabel?: string;
  icon: React.ReactNode;
  badge?: number;
  badgeVariant?: 'danger' | 'warning' | 'primary';
}

interface MenuGroup {
  groupName: string;
  items: MenuItem[];
  hasMastersSubmenu?: boolean;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentView,
  onSelectView,
  onOpenAllSections,
  isMobileOpen = false,
  onMobileClose,
  onSwitchPortal,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMastersOpen, setIsMastersOpen] = useState(true);
  const {
    pendingApplicationsCount,
    pendingProductsCount,
    openSupportCasesCount,
    pendingPayoutsCount,
    flaggedReviewsCount,
    hasPermission,
    badgesOn,
  } = useAdmin();
  // Only feeds the Safety badge, so it loads with the other badge lists, after the open screen.
  const sellers = useQuery(adminSellersQuery(badgesOn)).data ?? NO_SELLERS;
  const { profiles: safetyProfiles } = useSafety();

  // Server safety records (/api/safety/profiles) that need action. The server also lists each
  // profile again under old seller ids (legacySellerAliases.ts), so count real store slugs only.
  const safetyActionCount = useMemo(
    () =>
      sellers.filter((s) => {
        const profile = safetyProfiles[s.id];
        return profile ? computeSellerSafetyMetrics(profile).badgeLevel === 'ACTION_REQUIRED' : false;
      }).length,
    [sellers, safetyProfiles]
  );

  const isAnyMasterActive = MASTER_VIEW_KEYS.includes(currentView);

  // Auto-open Masters accordion whenever a master screen is navigated to
  useEffect(() => {
    if (isAnyMasterActive) {
      setIsMastersOpen(true);
    }
  }, [isAnyMasterActive]);

  const rawMasterSubItems: MenuItem[] = [
    {
      id: 'MASTER_CATEGORIES',
      label: 'Category & Subcategory',
      icon: <Tz.Categories className="w-4 h-4" />,
    },
    {
      id: 'MASTER_BRANDS',
      label: 'Brand',
      icon: <Award className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MASTER_UNITS',
      label: 'Unit & Measurement',
      icon: <Scale className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MASTER_ATTRIBUTES',
      label: 'Product Attributes',
      icon: <Sliders className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MASTER_VARIANTS',
      label: 'Variants & Sizes',
      icon: <Boxes className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MASTER_ADDONS',
      label: 'Add-ons & Customization',
      icon: <ListPlus className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MASTER_AVAILABILITY',
      label: 'Availability & Stock Configuration',
      icon: <Clock className="w-4 h-4 shrink-0" />,
    },
  ];

  const masterSubItems: MenuItem[] = rawMasterSubItems.filter((item) =>
    hasPermission(item.id, 'view')
  );

  const rawMenuGroups: MenuGroup[] = [
    {
      groupName: 'Platform Overview',
      items: [
        {
          id: 'DASHBOARD',
          label: 'Overview & Metrics',
          hindiLabel: 'डैशबोर्ड और रिपोर्ट',
          icon: <Tz.Home className="w-4 h-4" />,
        },
        {
          id: 'ANALYTICS',
          label: 'Reports & Analytics',
          hindiLabel: 'विस्तृत रिपोर्ट और ग्राफ',
          icon: <BarChart3 className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      groupName: 'Catalog & Configuration',
      hasMastersSubmenu: true,
      items: [
        {
          id: 'VERTICALS',
          label: 'Multi-Vertical Engine',
          hindiLabel: 'मल्टी-वर्टिकल मास्टर',
          icon: <Grid3X3 className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'PRODUCTS',
          label: 'Products & Inventory',
          hindiLabel: 'प्रोडक्ट और इन्वेंटरी स्टॉक',
          icon: <Tz.Package className="w-4 h-4" />,
          badge: pendingProductsCount,
          badgeVariant: 'warning',
        },
      ],
    },
    {
      groupName: 'Users & Merchant Governance',
      items: [
        {
          id: 'APPLICATIONS',
          label: 'Partner KYC & Review',
          hindiLabel: 'दुकानदार आवेदन (KYC)',
          icon: <UserCheck className="w-4 h-4 shrink-0" />,
          badge: pendingApplicationsCount,
          badgeVariant: 'danger',
        },
        {
          id: 'SELLERS',
          label: 'Master Partner Directory',
          hindiLabel: 'सभी पंजीकृत दुकानें',
          icon: <Store className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'SAFETY_QUALITY',
          label: 'Safety, Quality & Audits',
          hindiLabel: 'सुरक्षा, गुणवत्ता व परीक्षा',
          icon: <Tz.Security className="w-4 h-4" />,
          badge: safetyActionCount,
          badgeVariant: 'warning',
        },
        {
          id: 'CUSTOMERS',
          label: 'Customers Directory',
          hindiLabel: 'ग्राहक प्रबंधन',
          icon: <Tz.Profile className="w-4 h-4" />,
        },
      ],
    },
    {
      groupName: 'Logistics & Operations',
      items: [
        {
          id: 'SELLER_COVERAGE',
          label: 'Partner Coverage',
          hindiLabel: 'डिलीवरी क्षेत्र',
          icon: <Tz.Location className="w-4 h-4" />,
        },
        {
          id: 'ORDERS',
          label: 'Marketplace Orders',
          hindiLabel: 'लाइव आर्डर निगरानी',
          icon: <Tz.Orders className="w-4 h-4" />,
        },
        {
          id: 'DELIVERY_FLEET',
          label: 'Delivery Partners & Fleet',
          hindiLabel: 'डिलीवरी पार्टनर्स',
          icon: <Tz.TrackOrder className="w-4 h-4" />,
        },
        {
          id: 'SUPPORT',
          label: 'Disputes & Support',
          hindiLabel: 'शिकायतें और रिफंड',
          icon: <Tz.Support className="w-4 h-4" />,
          badge: openSupportCasesCount,
          badgeVariant: 'warning',
        },
      ],
    },
    {
      groupName: 'Growth, CMS & Engagement',
      items: [
        {
          id: 'OFFERS',
          label: 'Offers & Coupons',
          hindiLabel: 'ऑफर्स और कूपन',
          icon: <Tz.Offers className="w-4 h-4" />,
        },
        {
          id: 'CMS_BANNERS',
          label: 'Home Banners & CMS',
          hindiLabel: 'बैनर और पॉलिसी पेज',
          icon: <ImageIcon className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'REVIEWS',
          label: 'Reviews & Ratings',
          hindiLabel: 'रिव्यू मॉडरेशन',
          icon: <Star className="w-4 h-4 shrink-0" />,
          badge: flaggedReviewsCount,
          badgeVariant: 'warning',
        },
        {
          id: 'BROADCASTS',
          label: 'Notifications & Broadcasts',
          hindiLabel: 'अलर्ट और संदेश',
          icon: <Tz.Notifications className="w-4 h-4" />,
        },
      ],
    },
    {
      groupName: 'Finance & Tax',
      items: [
        {
          id: 'PAYOUTS',
          label: 'Payments & Partner Payouts',
          hindiLabel: 'भुगतान और सेटलमेंट',
          icon: <Tz.Payment className="w-4 h-4" />,
          badge: pendingPayoutsCount,
          badgeVariant: 'warning',
        },
        {
          id: 'FEE_RULES',
          label: 'Fee Rules & Shadow Pilot',
          hindiLabel: 'कमीशन और फीस नियम',
          icon: <Percent className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'POLICIES_TAX',
          label: 'Tax / GST & Cancel Rules',
          hindiLabel: 'टैक्स और कैंसलेशन नियम',
          icon: <Receipt className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      groupName: 'Access & System Governance',
      items: [
        {
          id: 'ROLES',
          label: 'Admin Users & Roles',
          hindiLabel: 'एडमिन भूमिकाएं (RBAC)',
          icon: <Users className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'SETTINGS',
          label: 'Platform Settings',
          hindiLabel: 'प्लेटफॉर्म सेटिंग्स',
          icon: <Tz.Settings className="w-4 h-4" />,
        },
        {
          id: 'AUDIT_LOGS',
          label: 'Audit Log',
          hindiLabel: 'सुरक्षा ऑडिट लॉग',
          icon: <Tz.History className="w-4 h-4" />,
        },
      ],
    },
  ];

  // Filter items based on active admin's RBAC view permissions and hide empty groups
  const menuGroups = rawMenuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasPermission(item.id, 'view')),
    }))
    .filter(
      (group) =>
        group.items.length > 0 || (group.hasMastersSubmenu && masterSubItems.length > 0)
    );

  // `collapsed` is the state of the menu being clicked: the laptop column can be collapsed while
  // the phone drawer never is.
  const handleMastersHeaderClick = (collapsed: boolean) => {
    if (collapsed) {
      setIsCollapsed(false);
      setIsMastersOpen(true);
      if (!isAnyMasterActive && masterSubItems.length > 0) {
        onSelectView(masterSubItems[0].id);
      }
      return;
    }
    setIsMastersOpen((prev) => !prev);
  };

  return (
    <PortalSidebarFrame
      label="Admin menu"
      collapsed={isCollapsed}
      onToggleCollapsed={() => setIsCollapsed((c) => !c)}
      isMobileOpen={isMobileOpen}
      onMobileClose={onMobileClose}
      header={({ collapsed }) => (
        <>
          <div className="w-9 h-9 rounded-xl bg-brand text-on-brand flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 text-left">
              <h2 className="font-bold text-ink text-sm truncate">Tazgo Admin</h2>
              <span className="text-xs font-medium text-ink-muted block truncate">Operations</span>
            </div>
          )}
        </>
      )}
      footer={({ collapsed }) => (
        <>
          {onSwitchPortal && (
            <PortalViewSwitch
              active="ADMIN"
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

            {group.hasMastersSubmenu && masterSubItems.length > 0 && (
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => handleMastersHeaderClick(collapsed)}
                  aria-expanded={!collapsed && isMastersOpen}
                  title={collapsed ? 'Masters' : undefined}
                  aria-label={collapsed ? 'Masters' : undefined}
                  className={`w-full flex items-center gap-3 rounded-xl text-left min-h-10 pointer-coarse:min-h-11 transition-colors cursor-pointer ${
                    collapsed ? 'justify-center px-2' : 'px-3 py-1.5'
                  } ${
                    isAnyMasterActive
                      ? 'text-brand-ink font-semibold'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink font-medium'
                  }`}
                >
                  <Database className={`w-4 h-4 shrink-0 ${isAnyMasterActive ? 'text-brand-ink' : 'text-ink-subtle'}`} />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate text-sm">Masters</span>
                      <span className="min-w-5 px-1.5 py-0.5 rounded-full text-xs font-semibold leading-none text-center bg-surface-muted text-ink-muted">
                        {masterSubItems.length}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-ink-subtle transition-transform duration-[var(--tz-dur-base)] ${
                          isMastersOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </>
                  )}
                </button>

                {!collapsed && isMastersOpen && (
                  <div className="ml-4 pl-2 border-l border-line space-y-0.5">
                    {masterSubItems.map((sub) => (
                      <SidebarItem
                        key={sub.id}
                        nested
                        icon={sub.icon}
                        label={sub.label}
                        active={currentView === sub.id}
                        collapsed={false}
                        onClick={() => {
                          onSelectView(sub.id);
                          onMobileClose?.();
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {group.items.map((item) => (
              <SidebarItem
                key={item.id}
                icon={item.icon}
                label={item.label}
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
  );
};
