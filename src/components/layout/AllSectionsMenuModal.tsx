/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../utils/scrollLock';
import {
  X,
  Search,
  LayoutGrid,
  ShoppingCart,
  ClipboardList,
  Navigation,
  BookOpen,
  MapPin,
  LayoutDashboard,
  BarChart3,
  Clock,
  Truck,
  UtensilsCrossed,
  SlidersHorizontal,
  ShieldCheck,
  Settings,
  Grid3X3,
  Package,
  UserCheck,
  Store,
  UserRound,
  Bike,
  Headphones,
  Layers,
  Award,
  Scale,
  Sliders,
  Boxes,
  ListPlus,
  PackageCheck,
  Tag,
  Image as ImageIcon,
  Star,
  Megaphone,
  Wallet,
  Percent,
  Receipt,
  Users,
  History,
  LogIn,
  UserPlus,
  KeyRound,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { SellerViewType } from './SellerSidebar';
import { AdminViewType } from './AdminSidebar';
import { AuthScreenType } from '../../features/auth/types';
import { useAdmin } from '../../contexts/AdminContext';
import { useCart } from '../../contexts/CartContext';
import { useCustomerOrders } from '../../contexts/CustomerOrdersContext';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { sellerOrderGroup } from '../../types/sellerOrders';
import { useUdhari } from '../../contexts/UdhariContext';
import { formatLocation, useLocation } from '../../contexts/LocationContext';
import { useAuth } from '../../contexts/AuthContext';
import type { PublicVertical } from '../../types/verticals';
import { fetchVerticals, isAbort } from '../../features/verticals/verticalApi';
import { verticalIcon } from '../../features/verticals/VerticalTabs';
import { formatINR } from '../../utils/currency';

export type PortalRole = 'CUSTOMER' | 'SELLER' | 'ADMIN';
export type CustomerViewType =
  | 'MARKETPLACE'
  | 'CART'
  | 'CHECKOUT'
  | 'ORDER_TRACKING'
  | 'ORDER_HISTORY'
  | 'MY_UDHAR';

type SectionFilterTab = 'ALL' | 'CUSTOMER' | 'SELLER' | 'ADMIN' | 'MASTERS' | 'ACCOUNT';

interface SectionMenuItem {
  id: string;
  label: string;
  description: string;
  keywords: string;
  icon: React.ReactNode;
  metaText?: string;
  isActive: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onSelect: () => void;
}

interface SectionGroup {
  id: string;
  category: Exclude<SectionFilterTab, 'ALL'>;
  title: string;
  subtitle: string;
  items: SectionMenuItem[];
}

interface AllSectionsMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePortalRole: PortalRole;
  customerView: CustomerViewType;
  /** The section (vertical id) the customer is browsing. */
  customerVerticalId: string;
  sellerView: SellerViewType;
  adminView: AdminViewType;
  /** `verticalId` opens that section of the home (an id from GET /api/catalog/verticals). */
  onNavigateCustomer: (view: CustomerViewType, verticalId?: string) => void;
  onTrackLatestOrder: () => void;
  onOpenVillageModal: () => void;
  /** Seller / admin (and masters) sections are listed only for people who can use them. */
  showCustomer?: boolean;
  showSeller?: boolean;
  showAdmin?: boolean;
  onNavigateSeller: (view: SellerViewType) => void;
  onNavigateAdmin: (view: AdminViewType) => void;
  onOpenAuthScreen: (screen: AuthScreenType) => void;
}

export const AllSectionsMenuModal: React.FC<AllSectionsMenuModalProps> = ({
  isOpen,
  onClose,
  activePortalRole,
  customerView,
  customerVerticalId,
  sellerView,
  adminView,
  showCustomer = true,
  showSeller = true,
  showAdmin = true,
  onNavigateCustomer,
  onTrackLatestOrder,
  onOpenVillageModal,
  onNavigateSeller,
  onNavigateAdmin,
  onOpenAuthScreen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SectionFilterTab>('ALL');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { location } = useLocation();
  const locationLabel = location ? formatLocation(location) : 'No delivery location selected';
  const { authUser } = useAuth();
  const { totalItemCount: cartItemCount } = useCart();
  const { orders: customerOrders, activeOrders } = useCustomerOrders();
  // The signed-in partner's real store and its orders (no store = nothing pending).
  const { store: sellerStore, orders: sellerOrders } = useSellerOrders();
  const { getCustomerLedgersGrouped } = useUdhari();
  const {
    pendingApplicationsCount,
    pendingProductsCount,
    openSupportCasesCount,
    pendingPayoutsCount,
    flaggedReviewsCount,
    hasPermission,
  } = useAdmin();

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setActiveFilter('ALL');
    const unlockScroll = lockBodyScroll();
    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // The sections offered at this location (the same list as the home tabs), loaded on open.
  // Shop counts come from the server and are only sent when a location is known.
  const [verticals, setVerticals] = useState<PublicVertical[]>([]);
  useEffect(() => {
    if (!isOpen || !showCustomer) return;
    const controller = new AbortController();
    fetchVerticals(location, controller.signal)
      .then(setVerticals)
      .catch((err) => {
        if (!isAbort(err)) setVerticals([]);
      });
    return () => controller.abort();
  }, [isOpen, showCustomer, location]);
  const sellerPendingCount = useMemo(
    () => sellerOrders.filter((o) => ['NEW', 'IN_PROGRESS'].includes(sellerOrderGroup(o.status))).length,
    [sellerOrders]
  );
  const sellerStoreName = sellerStore?.name ?? null;

  const customerLedgers = getCustomerLedgersGrouped('user_cust_1');
  const totalCustomerUdharOwed = customerLedgers.reduce(
    (acc, curr) => acc + curr.profile.outstandingBalancePaise,
    0
  );

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  const allSectionGroups: SectionGroup[] = useMemo(() => {
    const makeAdminItem = (
      view: AdminViewType,
      label: string,
      description: string,
      keywords: string,
      icon: React.ReactNode,
      metaText?: string
    ): SectionMenuItem => {
      const allowed = hasPermission(view, 'view');
      return {
        id: `admin_${view}`,
        label,
        description,
        keywords,
        icon,
        metaText,
        isActive: activePortalRole === 'ADMIN' && adminView === view,
        disabled: !allowed,
        disabledReason: !allowed ? 'Restricted for role' : undefined,
        onSelect: () => {
          if (!allowed) return;
          runAndClose(() => onNavigateAdmin(view));
        },
      };
    };

    return [
      {
        id: 'customer_marketplace',
        category: 'CUSTOMER',
        title: 'Customer Marketplace',
        subtitle: 'Browse shops, place orders and track deliveries',
        items: [
          ...verticals.map((vertical): SectionMenuItem => {
            const Icon = verticalIcon(vertical);
            const shops = vertical.shopCount;
            return {
              id: `cust_vertical_${vertical.id}`,
              label: vertical.name,
              description:
                vertical.serviceable === false
                  ? vertical.reason || 'Not available at your location yet'
                  : vertical.description || `Shop ${vertical.name.toLowerCase()} near you`,
              keywords: `customer section shop ${vertical.name} ${vertical.hindiName ?? ''} ${vertical.kind === 'QUICK' ? 'quick instant grocery' : 'shops stores'}`,
              icon: <Icon className="w-4 h-4 text-brand-ink" />,
              metaText:
                vertical.serviceable === false
                  ? 'Not here yet'
                  : vertical.kind === 'STORES' && shops !== undefined
                  ? `${shops} ${shops === 1 ? 'shop' : 'shops'}`
                  : undefined,
              isActive:
                activePortalRole === 'CUSTOMER' &&
                customerView === 'MARKETPLACE' &&
                customerVerticalId === vertical.id,
              onSelect: () => runAndClose(() => onNavigateCustomer('MARKETPLACE', vertical.id)),
            };
          }),
          {
            id: 'cust_cart',
            label: 'Shopping Cart',
            description: 'Review selected items and adjust quantities',
            keywords: 'cart bag basket items checkout customer',
            icon: <ShoppingCart className="w-4 h-4 text-info" />,
            metaText: `${cartItemCount} ${cartItemCount === 1 ? 'item' : 'items'}`,
            isActive: activePortalRole === 'CUSTOMER' && (customerView === 'CART' || customerView === 'CHECKOUT'),
            onSelect: () => runAndClose(() => onNavigateCustomer('CART')),
          },
          {
            id: 'cust_orders',
            label: 'My Orders & History',
            description: 'View active and past orders across all shops',
            keywords: 'orders order list history past purchases receipts',
            icon: <ClipboardList className="w-4 h-4 text-brand-ink" />,
            metaText: `${customerOrders.length} total`,
            isActive: activePortalRole === 'CUSTOMER' && customerView === 'ORDER_HISTORY',
            onSelect: () => runAndClose(() => onNavigateCustomer('ORDER_HISTORY')),
          },
          {
            id: 'cust_tracking',
            label: 'Live Order Tracking',
            description: 'Real-time kitchen prep & runner delivery status',
            keywords: 'track tracking live status runner delivery eta',
            icon: <Navigation className="w-4 h-4 text-info" />,
            metaText: activeOrders.length > 0 ? `${activeOrders.length} active` : 'Latest',
            isActive: activePortalRole === 'CUSTOMER' && customerView === 'ORDER_TRACKING',
            onSelect: () => runAndClose(() => onTrackLatestOrder()),
          },
          {
            id: 'cust_udhar',
            label: 'Mera Udhar Khata',
            description: 'Check shop credit balances and settlement history',
            keywords: 'udhar udhari khata credit ledger due balance',
            icon: <BookOpen className="w-4 h-4 text-warning" />,
            metaText:
              totalCustomerUdharOwed > 0 ? formatINR(totalCustomerUdharOwed) : 'Clear',
            isActive: activePortalRole === 'CUSTOMER' && customerView === 'MY_UDHAR',
            onSelect: () => runAndClose(() => onNavigateCustomer('MY_UDHAR')),
          },
          {
            id: 'cust_village',
            label: 'Delivery Location',
            description: `Current location: ${locationLabel}`,
            keywords: 'location area address pincode landmark change delivery',
            icon: <MapPin className="w-4 h-4 text-brand-ink" />,
            metaText: locationLabel,
            isActive: false,
            onSelect: () => runAndClose(() => onOpenVillageModal()),
          },
        ],
      },
      {
        id: 'seller_portal',
        category: 'SELLER',
        title: 'Partner Portal',
        subtitle: sellerStoreName
          ? `Managing ${sellerStoreName} — orders, catalog, bulk inventory, and compliance`
          : 'Set up your store — orders, catalog, bulk inventory, and compliance',
        items: [
          {
            id: 'seller_dashboard',
            label: 'Store Dashboard',
            description: 'Daily sales KPIs, pending alerts & store overview',
            keywords: 'partner seller dashboard home summary kpi sales',
            icon: <LayoutDashboard className="w-4 h-4 text-brand-ink" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'DASHBOARD',
            onSelect: () => runAndClose(() => onNavigateSeller('DASHBOARD')),
          },
          {
            id: 'seller_analytics',
            label: 'Store Analytics',
            description: 'Revenue trends, top items & fulfillment speed',
            keywords: 'partner seller analytics reports charts performance revenue',
            icon: <BarChart3 className="w-4 h-4 text-info" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'ANALYTICS',
            onSelect: () => runAndClose(() => onNavigateSeller('ANALYTICS')),
          },
          {
            id: 'seller_terminal',
            label: 'Live Orders Queue & Terminal',
            description: 'Accept incoming orders with 5:00 countdown & pack',
            keywords: 'partner seller orders queue terminal kitchen packing accept timer',
            icon: <Clock className="w-4 h-4 text-error" />,
            metaText: sellerPendingCount > 0 ? `${sellerPendingCount} pending` : 'Clear',
            isActive: activePortalRole === 'SELLER' && sellerView === 'TERMINAL',
            onSelect: () => runAndClose(() => onNavigateSeller('TERMINAL')),
          },
          {
            id: 'seller_dispatch',
            label: 'In-House Delivery Fleet',
            description: 'Assign shop runners and track dispatch',
            keywords: 'partner seller delivery fleet runner dispatch riders',
            icon: <Truck className="w-4 h-4 text-brand-ink" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'DISPATCH',
            onSelect: () => runAndClose(() => onNavigateSeller('DISPATCH')),
          },
          {
            id: 'seller_catalog',
            label: 'Menu & Products',
            description: 'Add new dishes/groceries and manage store catalog',
            keywords: 'partner seller menu products catalog add product items dishes',
            icon: <UtensilsCrossed className="w-4 h-4 text-warning" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'CATALOG',
            onSelect: () => runAndClose(() => onNavigateSeller('CATALOG')),
          },
          {
            id: 'seller_inventory',
            label: 'Inventory & Stock (Bulk Update)',
            description: 'Stock counts, availability toggles & bulk price/stock editor',
            keywords: 'partner seller inventory stock bulk update price quantity out of stock',
            icon: <SlidersHorizontal className="w-4 h-4 text-brand-ink" />,
            metaText: 'Bulk edit',
            isActive: activePortalRole === 'SELLER' && sellerView === 'INVENTORY',
            onSelect: () => runAndClose(() => onNavigateSeller('INVENTORY')),
          },
          {
            id: 'seller_udhari',
            label: 'Customer Udhari Khata',
            description: 'Approve customer credit limits and record repayments',
            keywords: 'partner seller udhari khata credit ledger customers due',
            icon: <BookOpen className="w-4 h-4 text-warning" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'UDHARI',
            onSelect: () => runAndClose(() => onNavigateSeller('UDHARI')),
          },
          {
            id: 'seller_safety',
            label: 'Safety, Quality & Exam',
            description: 'Hygiene training, checklists & certification assessment',
            keywords: 'partner seller safety quality hygiene training exam certificate checklist',
            icon: <ShieldCheck className="w-4 h-4 text-success" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'SAFETY_QUALITY',
            onSelect: () => runAndClose(() => onNavigateSeller('SAFETY_QUALITY')),
          },
          {
            id: 'seller_settings',
            label: 'Store Settings & UPI QR',
            description: 'Operating hours, UPI ID, delivery radius & alerts',
            keywords: 'partner seller settings upi qr hours timings store profile',
            icon: <Settings className="w-4 h-4 text-ink-muted" />,
            isActive: activePortalRole === 'SELLER' && sellerView === 'SETTINGS',
            onSelect: () => runAndClose(() => onNavigateSeller('SETTINGS')),
          },
        ],
      },
      {
        id: 'admin_core',
        category: 'ADMIN',
        title: 'Admin — Overview, Merchants & Operations',
        subtitle: 'Platform governance, KYC onboarding, orders, fleet, and safety audits',
        items: [
          makeAdminItem(
            'DASHBOARD',
            'Overview & Metrics',
            'Marketplace GMV, active shops & operational alerts',
            'admin dashboard overview metrics kpi summary',
            <LayoutDashboard className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'ANALYTICS',
            'Reports & Analytics',
            'Orders by city, vertical mix & growth charts',
            'admin analytics reports charts trends export',
            <BarChart3 className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'VERTICALS',
            'Multi-Vertical Engine',
            'Configure Food, Grocery and new marketplace verticals',
            'admin verticals engine food grocery configuration',
            <Grid3X3 className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'PRODUCTS',
            'Products & Inventory',
            'Global catalog moderation, pricing & stock oversight',
            'admin products inventory catalog moderation skus',
            <Package className="w-4 h-4 text-warning" />,
            pendingProductsCount > 0 ? `${pendingProductsCount} pending` : undefined
          ),
          makeAdminItem(
            'APPLICATIONS',
            'Partner KYC & Review',
            'Verify documents and approve new partners',
            'admin partner applications kyc onboarding approve',
            <UserCheck className="w-4 h-4 text-error" />,
            pendingApplicationsCount > 0 ? `${pendingApplicationsCount} pending` : undefined
          ),
          makeAdminItem(
            'SELLERS',
            'Master Partner Directory',
            'Manage all registered shops, statuses & commissions',
            'admin partners directory shops merchants list',
            <Store className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'SAFETY_QUALITY',
            'Safety, Quality & Audits',
            'Review partner exams, inspection scores & compliance',
            'admin safety quality audits exams certificates hygiene',
            <ShieldCheck className="w-4 h-4 text-success" />
          ),
          makeAdminItem(
            'CUSTOMERS',
            'Customers Directory',
            'Customer accounts, city coverage & order volume',
            'admin customers users directory buyers',
            <UserRound className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'SELLER_COVERAGE',
            'Partner Coverage',
            'Manage service areas, pincodes & delivery routes',
            'admin pincodes service areas routes delivery zones',
            <MapPin className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'ORDERS',
            'Marketplace Orders',
            'Live order monitoring and status intervention',
            'admin orders marketplace live monitoring list',
            <ClipboardList className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'DELIVERY_FLEET',
            'Delivery Partners & Fleet',
            'Track riders, service-area assignments & delivery SLAs',
            'admin delivery fleet partners riders logistics',
            <Bike className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'SUPPORT',
            'Disputes & Support',
            'Handle buyer tickets, refunds & escalation cases',
            'admin support disputes tickets complaints refunds',
            <Headphones className="w-4 h-4 text-warning" />,
            openSupportCasesCount > 0 ? `${openSupportCasesCount} open` : undefined
          ),
        ],
      },
      {
        id: 'admin_masters',
        category: 'MASTERS',
        title: 'Product Masters (8)',
        subtitle: 'Centralized catalog taxonomy shared across Admin and Partner portals',
        items: [
          makeAdminItem(
            'MASTER_CATEGORIES',
            'Category & Subcategory Master',
            'Manage Food and Grocery department trees',
            'master categories subcategories tree catalog',
            <Layers className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'MASTER_BRANDS',
            'Brand Master',
            'Verified national, regional & local brands',
            'master brands manufacturers labels',
            <Award className="w-4 h-4 text-warning" />
          ),
          makeAdminItem(
            'MASTER_UNITS',
            'Unit & Measurement Master',
            'kg, g, pav, litre, plate, packet & piece standards',
            'master units measurement weight kg gram pav litre',
            <Scale className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'MASTER_ATTRIBUTES',
            'Product Attribute Master',
            'Diet type, spice level, organic, shelf life & tags',
            'master attributes specs veg organic spice',
            <Sliders className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'MASTER_VARIANTS',
            'Variant & Size Master',
            'Half/Full portions, 250g/500g/1kg pack templates',
            'master variants sizes portions packs half full',
            <Boxes className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'MASTER_ADDONS',
            'Add-ons & Customization Master',
            'Extra roti, butter, raita & custom food toppings',
            'master addons customization extras toppings',
            <ListPlus className="w-4 h-4 text-warning" />
          ),
          makeAdminItem(
            'MASTER_AVAILABILITY',
            'Availability & Stock Config',
            'Meal time slots, low-stock thresholds & auto-pause',
            'master availability stock config thresholds slots',
            <Clock className="w-4 h-4 text-success" />
          ),
        ],
      },
      {
        id: 'admin_growth_finance',
        category: 'ADMIN',
        title: 'Admin — Growth, Finance & System',
        subtitle: 'Promotions, CMS banners, payouts, GST rules, RBAC roles, and audit logs',
        items: [
          makeAdminItem(
            'OFFERS',
            'Offers & Coupons',
            'Create location-based promo codes and discount campaigns',
            'admin offers coupons discounts promo codes',
            <Tag className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'CMS_BANNERS',
            'Home Banners & CMS',
            'Hero banners, featured shops & policy pages',
            'admin cms banners home featured shops content',
            <ImageIcon className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'REVIEWS',
            'Reviews & Ratings',
            'Moderate customer ratings and flagged feedback',
            'admin reviews ratings moderation feedback',
            <Star className="w-4 h-4 text-warning" />,
            flaggedReviewsCount > 0 ? `${flaggedReviewsCount} flagged` : undefined
          ),
          makeAdminItem(
            'BROADCASTS',
            'Notifications & Broadcasts',
            'Manage announcements and notices for customers and partners',
            'admin broadcasts notifications announcements alerts',
            <Megaphone className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'PAYOUTS',
            'Payments & Partner Payouts',
            'Verify settlement batches, UTRs & customer refunds',
            'admin payouts payments settlements refunds utr',
            <Wallet className="w-4 h-4 text-brand-ink" />,
            pendingPayoutsCount > 0 ? `${pendingPayoutsCount} due` : undefined
          ),
          makeAdminItem(
            'FEE_RULES',
            'Fee Rules & Shadow Pilot',
            'Commission slabs, delivery charges & pilot fees',
            'admin fee rules commission charges shadow pilot',
            <Percent className="w-4 h-4 text-info" />
          ),
          makeAdminItem(
            'POLICIES_TAX',
            'Tax / GST & Cancel Rules',
            'Configure GST slabs and cancellation windows',
            'admin tax gst policies cancellation rules',
            <Receipt className="w-4 h-4 text-ink-muted" />
          ),
          makeAdminItem(
            'UDHARI',
            'Udhari Credit Oversight',
            'Platform-wide credit exposure & overdue flags',
            'admin udhari credit oversight ledger risk',
            <BookOpen className="w-4 h-4 text-warning" />
          ),
          makeAdminItem(
            'ROLES',
            'Admin Users & Roles',
            'Role-based access control matrix & team invites',
            'admin roles users rbac permissions access',
            <Users className="w-4 h-4 text-brand-ink" />
          ),
          makeAdminItem(
            'SETTINGS',
            'Platform Settings',
            'Global marketplace defaults, branding & toggles',
            'admin settings platform configuration global',
            <Settings className="w-4 h-4 text-ink-muted" />
          ),
          makeAdminItem(
            'AUDIT_LOGS',
            'Immutable Audit Trail',
            'Chronological security and administrative action logs',
            'admin audit logs security trail history',
            <History className="w-4 h-4 text-ink" />
          ),
        ],
      },
      // Sign-in screens are for guests only; a signed-in user signs out from the account menu.
      ...(authUser
        ? []
        : [
            {
              id: 'account_auth',
              category: 'ACCOUNT' as const,
              title: 'Account & Authentication',
              subtitle: 'Sign-in, registration, and password recovery screens',
              items: [
                {
                  id: 'auth_login',
                  label: 'Sign In / Login',
                  description: 'Customer, Partner & Admin login screen',
                  keywords: 'auth login sign in account password otp',
                  icon: <LogIn className="w-4 h-4 text-brand-ink" />,
                  isActive: false,
                  onSelect: () => runAndClose(() => onOpenAuthScreen('LOGIN')),
                },
                {
                  id: 'auth_signup',
                  label: 'Create Account / Sign Up',
                  description: 'Register a new buyer or partner account',
                  keywords: 'auth signup register create account join',
                  icon: <UserPlus className="w-4 h-4 text-info" />,
                  isActive: false,
                  onSelect: () => runAndClose(() => onOpenAuthScreen('SIGNUP')),
                },
                {
                  id: 'auth_forgot',
                  label: 'Forgot Password',
                  description: 'Request mobile OTP or email recovery link',
                  keywords: 'auth forgot password recovery otp reset',
                  icon: <KeyRound className="w-4 h-4 text-warning" />,
                  isActive: false,
                  onSelect: () => runAndClose(() => onOpenAuthScreen('FORGOT_PASSWORD')),
                },
              ],
            }
          ]),
    ];
  }, [
    authUser,
    activePortalRole,
    customerView,
    customerVerticalId,
    sellerView,
    adminView,
    verticals,
    cartItemCount,
    customerOrders.length,
    activeOrders.length,
    totalCustomerUdharOwed,
    locationLabel,
    sellerStoreName,
    sellerPendingCount,
    pendingProductsCount,
    pendingApplicationsCount,
    openSupportCasesCount,
    flaggedReviewsCount,
    pendingPayoutsCount,
    hasPermission,
    onNavigateCustomer,
    onTrackLatestOrder,
    onOpenVillageModal,
    onNavigateSeller,
    onNavigateAdmin,
    onOpenAuthScreen,
  ]);

  const sectionGroups = useMemo(
    () =>
      allSectionGroups.filter((group) =>
        group.category === 'CUSTOMER'
          ? showCustomer
          : group.category === 'SELLER'
          ? showSeller
          : group.category === 'ADMIN' || group.category === 'MASTERS'
          ? showAdmin
          : true
      ),
    [allSectionGroups, showCustomer, showSeller, showAdmin]
  );

  const totalSectionCount = useMemo(
    () => sectionGroups.reduce((sum, g) => sum + g.items.length, 0),
    [sectionGroups]
  );

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionGroups
      .filter((group) => activeFilter === 'ALL' || group.category === activeFilter)
      .map((group) => ({
        ...group,
        items: q
          ? group.items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.keywords.toLowerCase().includes(q) ||
                group.title.toLowerCase().includes(q)
            )
          : group.items,
      }))
      .filter((group) => group.items.length > 0);
  }, [sectionGroups, activeFilter, searchQuery]);

  const matchedItemCount = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredGroups]
  );

  if (!isOpen) return null;

  const filterTabs: { key: SectionFilterTab; label: string; count: number }[] = [
    { key: 'ALL', label: 'All Sections', count: totalSectionCount },
    {
      key: 'CUSTOMER',
      label: 'Customer',
      count: sectionGroups
        .filter((g) => g.category === 'CUSTOMER')
        .reduce((s, g) => s + g.items.length, 0),
    },
    {
      key: 'SELLER',
      label: 'Partner',
      count: sectionGroups
        .filter((g) => g.category === 'SELLER')
        .reduce((s, g) => s + g.items.length, 0),
    },
    {
      key: 'ADMIN',
      label: 'Admin',
      count: sectionGroups
        .filter((g) => g.category === 'ADMIN')
        .reduce((s, g) => s + g.items.length, 0),
    },
    {
      key: 'MASTERS',
      label: 'Masters',
      count: sectionGroups
        .filter((g) => g.category === 'MASTERS')
        .reduce((s, g) => s + g.items.length, 0),
    },
    {
      key: 'ACCOUNT',
      label: 'Account',
      count: sectionGroups
        .filter((g) => g.category === 'ACCOUNT')
        .reduce((s, g) => s + g.items.length, 0),
    },
  ];

  const modalMarkup = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="All Sections Menu"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative z-10 w-full max-w-5xl h-[min(88dvh,820px)] max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)] bg-card rounded-2xl border border-line shadow-2xl flex flex-col overflow-hidden text-left">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-line bg-card flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand-ink border border-brand/20 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-ink leading-tight truncate">
                All Sections Menu
              </h2>
              <p className="text-xs text-ink-muted mt-0.5 truncate">
                Jump directly to any screen across Customer, Partner, Admin &amp; Product Masters ({totalSectionCount} sections)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close All Sections Menu"
            className="w-9 h-9 rounded-full border border-line bg-page hover:bg-surface-muted text-ink-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Portal Filter Bar */}
        <div className="px-4 sm:px-6 py-3 bg-page border-b border-line space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any section (e.g. inventory, orders, bulk update, masters, udhari, safety, payouts...)"
              className="w-full h-10 pl-10 pr-20 bg-card border border-line rounded-xl text-xs sm:text-sm text-ink placeholder:text-ink-muted outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter sections by portal"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {/* A filter with nothing in it (e.g. Account once signed in) is not offered. */}
            {filterTabs.filter((tab) => tab.key === 'ALL' || tab.count > 0).map((tab) => {
              const isSelected = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-brand text-white'
                      : 'bg-card text-ink-muted border border-line hover:text-ink hover:bg-surface-muted'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      isSelected ? 'text-white/85' : 'text-ink-muted'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Sections Directory */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-4 sm:p-6 space-y-7 bg-card">
          {filteredGroups.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-page border border-line text-ink-muted flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-ink">
                No sections match &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-xs text-ink-muted">
                Try searching for Inventory, Orders, Food, Grocery, Masters, Safety, or Payouts.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('ALL');
                }}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full text-xs font-semibold bg-brand text-white hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <section key={group.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-line">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{group.title}</h3>
                    <p className="text-xs text-ink-muted mt-0.5">{group.subtitle}</p>
                  </div>
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    {group.items.length} {group.items.length === 1 ? 'section' : 'sections'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={item.onSelect}
                      className={`group flex items-start gap-3 p-3 rounded-xl border text-left transition-colors ${
                        item.disabled
                          ? 'bg-page border-line opacity-60 cursor-not-allowed'
                          : item.isActive
                          ? 'bg-brand-soft border-brand cursor-pointer'
                          : 'bg-card border-line hover:border-brand/60 hover:bg-page cursor-pointer'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          item.isActive
                            ? 'bg-card border-brand/30'
                            : 'bg-page border-line group-hover:bg-card'
                        }`}
                      >
                        {item.disabled ? (
                          <Lock className="w-4 h-4 text-ink-muted" />
                        ) : (
                          item.icon
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold truncate ${
                              item.isActive ? 'text-brand-ink' : 'text-ink'
                            }`}
                          >
                            {item.label}
                          </span>
                          {!item.disabled && (
                            <ChevronRight
                              className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                item.isActive ? 'text-brand-ink' : 'text-ink-subtle'
                              }`}
                            />
                          )}
                        </div>

                        <p className="text-[11px] text-ink-muted line-clamp-1 mt-0.5">
                          {item.disabled ? item.disabledReason : item.description}
                        </p>

                        {(item.metaText || item.isActive) && !item.disabled && (
                          <div className="flex items-center gap-1.5 mt-1 text-[11px] tabular-nums">
                            {item.isActive && (
                              <span className="font-semibold text-brand-ink">Current view</span>
                            )}
                            {item.isActive && item.metaText && (
                              <span className="text-ink-subtle" aria-hidden="true">
                                ·
                              </span>
                            )}
                            {item.metaText && (
                              <span className="font-semibold text-ink-muted">{item.metaText}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-line bg-page flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted shrink-0">
          <span className="tabular-nums">
            Showing <strong className="text-ink">{matchedItemCount}</strong> of{' '}
            <strong className="text-ink">{totalSectionCount}</strong> sections
          </span>
          <span>Press Esc to close</span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalMarkup;
  return createPortal(modalMarkup, document.body);
};
