/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import {
  adminPath,
  authPath,
  cartPath,
  checkoutPath,
  customerPath,
  homePath,
  orderTrackingPath,
  parseRoute,
  portalOf,
  PROFILE_PATH,
  BECOME_PARTNER_PATH,
  sellerPath,
  legacySellerRedirect,
  type CustomerView,
  type ReturnState,
  type UserPortalRole,
} from './routing/routes';
import { NotFoundScreen } from './routing/NotFoundScreen';
import {
  ShoppingBag,
  Store,
  Clock,
  CheckCircle2,
  MapPin,
  ChevronDown,
  ArrowRight,
  ClipboardList,
  BookOpen,
  Shield,
  Menu,
  Bell,
  LayoutGrid,
  X,
} from 'lucide-react';

// Contexts & Constants
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { formatLocation, LocationProvider, useLocation } from './contexts/LocationContext';
import { CartProvider, useCart } from './contexts/CartContext';
import { OrderProvider, useOrders } from './contexts/OrderContext';
import { CustomerOrdersProvider, useCustomerOrders } from './contexts/CustomerOrdersContext';
import { SellerOrdersProvider, useSellerOrders } from './contexts/SellerOrdersContext';
import { sellerOrderGroup } from './types/sellerOrders';
import { SellerProvider, useSeller } from './contexts/SellerContext';
import { UdhariProvider, useUdhari } from './contexts/UdhariContext';
import { AdminProvider, useAdmin } from './contexts/AdminContext';
import { SafetyProvider } from './contexts/SafetyContext';
import { ThemeProvider, brandModeForVertical, useTheme } from './contexts/ThemeContext';

// Design System & Layout Components
import { Button } from './components/ui/Button';
import { Badge } from './components/ui/Badge';
import { Breadcrumbs } from './components/layout/Breadcrumbs';
import { CustomerDrawer } from './components/layout/CustomerDrawer';
import { SellerSidebar, SellerViewType } from './components/layout/SellerSidebar';
import { AdminSidebar, AdminViewType, MASTER_VIEW_KEYS } from './components/layout/AdminSidebar';
import { AllSectionsMenuModal } from './components/layout/AllSectionsMenuModal';

// Customer Feature Views
import { AddressPickerModal, type AddressPickerPurpose } from './features/addresses/AddressPickerModal';
import { CustomerHome } from './features/verticals/CustomerHome';
import { PageSkeleton, PortalPageSkeleton } from './components/feedback/Skeletons';
const CartView = lazy(() => import('./features/cart/CartView').then((module) => ({ default: module.CartView })));
const CheckoutView = lazy(() => import('./features/checkout/CheckoutView').then((module) => ({ default: module.CheckoutView })));
const OrderTrackingView = lazy(() => import('./features/orders/OrderTrackingView').then((module) => ({ default: module.OrderTrackingView })));
const OrderHistoryView = lazy(() => import('./features/orders/OrderHistoryView').then((module) => ({ default: module.OrderHistoryView })));
const CustomerUdharView = lazy(() => import('./features/udhari/CustomerUdharView').then((module) => ({ default: module.CustomerUdharView })));

// Seller Feature Views
const SellerDashboardView = lazy(() => import('./features/seller/SellerDashboardView').then((module) => ({ default: module.SellerDashboardView })));
const SellerOrdersTerminal = lazy(() => import('./features/seller/SellerOrdersTerminal').then((module) => ({ default: module.SellerOrdersTerminal })));
const SellerDispatchView = lazy(() => import('./features/seller/SellerDispatchView').then((module) => ({ default: module.SellerDispatchView })));
const SellerUdhariView = lazy(() => import('./features/udhari/SellerUdhariView').then((module) => ({ default: module.SellerUdhariView })));
const SellerStoreProductsView = lazy(() => import('./features/seller/catalog/SellerStoreProductsView').then((module) => ({ default: module.SellerStoreProductsView })));
const SellerSettingsView = lazy(() => import('./features/seller/SellerSettingsView').then((module) => ({ default: module.SellerSettingsView })));
const SellerAnalyticsView = lazy(() => import('./features/seller/SellerAnalyticsView').then((module) => ({ default: module.SellerAnalyticsView })));
const SellerSafetyQualityView = lazy(() => import('./features/seller/SellerSafetyQualityView').then((module) => ({ default: module.SellerSafetyQualityView })));

// Admin Feature Views
const AdminDashboardView = lazy(() => import('./features/admin/AdminDashboardView').then((module) => ({ default: module.AdminDashboardView })));
const AdminSellerApplicationsView = lazy(() => import('./features/admin/AdminSellerApplicationsView').then((module) => ({ default: module.AdminSellerApplicationsView })));
const AdminSellerDirectoryView = lazy(() => import('./features/admin/AdminSellerDirectoryView').then((module) => ({ default: module.AdminSellerDirectoryView })));
const AdminSellerCoverageView = lazy(() => import('./features/admin/AdminSellerCoverageView').then((module) => ({ default: module.AdminSellerCoverageView })));
const AdminFeeRulesView = lazy(() => import('./features/admin/AdminFeeRulesView').then((module) => ({ default: module.AdminFeeRulesView })));
const AdminOrdersView = lazy(() => import('./features/admin/AdminOrdersView').then((module) => ({ default: module.AdminOrdersView })));
const AdminSupportView = lazy(() => import('./features/admin/AdminSupportView').then((module) => ({ default: module.AdminSupportView })));
const AdminAuditLogsView = lazy(() => import('./features/admin/AdminAuditLogsView').then((module) => ({ default: module.AdminAuditLogsView })));
const AdminVerticalsView = lazy(() => import('./features/admin/AdminVerticalsView').then((module) => ({ default: module.AdminVerticalsView })));
const AdminProductsView = lazy(() => import('./features/admin/AdminProductsView').then((module) => ({ default: module.AdminProductsView })));
const AdminOffersView = lazy(() => import('./features/admin/AdminOffersView').then((module) => ({ default: module.AdminOffersView })));
const AdminUdhariView = lazy(() => import('./features/admin/AdminUdhariView').then((module) => ({ default: module.AdminUdhariView })));
const AdminRolesView = lazy(() => import('./features/admin/AdminRolesView').then((module) => ({ default: module.AdminRolesView })));
const AdminSettingsView = lazy(() => import('./features/admin/AdminSettingsView').then((module) => ({ default: module.AdminSettingsView })));
const AdminCustomersView = lazy(() => import('./features/admin/AdminCustomersView').then((module) => ({ default: module.AdminCustomersView })));
const AdminPayoutsView = lazy(() => import('./features/admin/AdminPayoutsView').then((module) => ({ default: module.AdminPayoutsView })));
const AdminAnalyticsView = lazy(() => import('./features/admin/AdminAnalyticsView').then((module) => ({ default: module.AdminAnalyticsView })));
const AdminCmsBannersView = lazy(() => import('./features/admin/AdminCmsBannersView').then((module) => ({ default: module.AdminCmsBannersView })));
const AdminReviewsView = lazy(() => import('./features/admin/AdminReviewsView').then((module) => ({ default: module.AdminReviewsView })));
const AdminBroadcastsView = lazy(() => import('./features/admin/AdminBroadcastsView').then((module) => ({ default: module.AdminBroadcastsView })));
const AdminTaxPoliciesView = lazy(() => import('./features/admin/AdminTaxPoliciesView').then((module) => ({ default: module.AdminTaxPoliciesView })));
const AdminDeliveryFleetView = lazy(() => import('./features/admin/AdminDeliveryFleetView').then((module) => ({ default: module.AdminDeliveryFleetView })));
const AdminSafetyQualityView = lazy(() => import('./features/admin/AdminSafetyQualityView').then((module) => ({ default: module.AdminSafetyQualityView })));
import { AdminAccessGate } from './features/admin/AdminAccessGate';
const AdminHeaderTools = lazy(() => import('./features/admin/components/AdminHeaderTools').then((module) => ({ default: module.AdminHeaderTools })));

// Centralized Masters Views
const CategorySubcategoryMasterView = lazy(() => import('./features/admin/masters/CategorySubcategoryMasterView').then((module) => ({ default: module.CategorySubcategoryMasterView })));
const BrandMasterView = lazy(() => import('./features/admin/masters/BrandMasterView').then((module) => ({ default: module.BrandMasterView })));
const UnitMeasurementMasterView = lazy(() => import('./features/admin/masters/UnitMeasurementMasterView').then((module) => ({ default: module.UnitMeasurementMasterView })));
const ProductAttributeMasterView = lazy(() => import('./features/admin/masters/ProductAttributeMasterView').then((module) => ({ default: module.ProductAttributeMasterView })));
const ProductVariantSizeMasterView = lazy(() => import('./features/admin/masters/ProductVariantSizeMasterView').then((module) => ({ default: module.ProductVariantSizeMasterView })));
const AddonsCustomizationMasterView = lazy(() => import('./features/admin/masters/AddonsCustomizationMasterView').then((module) => ({ default: module.AddonsCustomizationMasterView })));
const PackagingMasterView = lazy(() => import('./features/admin/masters/PackagingMasterView').then((module) => ({ default: module.PackagingMasterView })));
const AvailabilityStockConfigMasterView = lazy(() => import('./features/admin/masters/AvailabilityStockConfigMasterView').then((module) => ({ default: module.AvailabilityStockConfigMasterView })));

// Authentication UI Suite (Design / UI Layer)
const AuthExperience = lazy(() => import('./features/auth/AuthExperience').then((module) => ({ default: module.AuthExperience })));
import { AccountDropdown } from './features/auth/components/AccountDropdown';
import { ProfileScreen, type ProfileNotice } from './features/profile/ProfileScreen';
import { BecomePartnerScreen } from './features/partnerSignup/BecomePartnerScreen';
import { LogoutConfirmModal } from './features/auth/components/LogoutConfirmModal';
import { AuthAccountSummary, AuthScreenType } from './features/auth/types';

import { formatINR } from './utils/currency';

const ADMIN_VIEW_LABELS: Record<AdminViewType, string> = {
  DASHBOARD: 'Overview & Metrics',
  ANALYTICS: 'Reports & Business Analytics',
  VERTICALS: 'Multi-Vertical Engine',
  MASTER_CATEGORIES: 'Category & Subcategory Master',
  MASTER_BRANDS: 'Brand Master',
  MASTER_UNITS: 'Unit & Measurement Master',
  MASTER_ATTRIBUTES: 'Product Attribute Master',
  MASTER_VARIANTS: 'Product Variant & Size Master',
  MASTER_ADDONS: 'Add-ons & Customization Master',
  MASTER_PACKAGING: 'Packaging Master',
  MASTER_AVAILABILITY: 'Availability & Stock Configuration',
  PRODUCTS: 'Products & Inventory',
  APPLICATIONS: 'Partner KYC & Review',
  SELLERS: 'Master Partner Directory',
  SAFETY_QUALITY: 'Safety, Quality & Assessments',
  CUSTOMERS: 'Customers Directory',
  SELLER_COVERAGE: 'Partner Delivery Coverage',
  ORDERS: 'Marketplace Orders',
  DELIVERY_FLEET: 'Delivery Partners & Fleet',
  OFFERS: 'Offers & Coupons',
  CMS_BANNERS: 'Home Banners, Featured Shops & CMS',
  REVIEWS: 'Reviews & Ratings Moderation',
  BROADCASTS: 'Notifications & Village Broadcasts',
  PAYOUTS: 'Payments, Refunds & Partner Payouts',
  FEE_RULES: 'Fee Rules & Shadow Pilot',
  POLICIES_TAX: 'Tax / GST & Cancellation Policies',
  UDHARI: 'Udhari Credit Oversight',
  SUPPORT: 'Disputes & Customer Support',
  ROLES: 'Admin Users & Roles',
  SETTINGS: 'Platform Settings',
  AUDIT_LOGS: 'Immutable Audit Trail',
};


const VERTICAL_STORAGE_KEY = 'grambazaar_vertical';
const QUICK_VERTICAL_ID = 'QUICK';

function MainMarketplaceApp() {
  const { authUser, dbProfile, authLoading, needsPhoneVerification, phoneOtpEnabled, authFeaturesLoaded, signOutUser } =
    useAuth();
  const { location, needsAddressChoice } = useLocation();
  const { itemCount } = useCart();
  const {
    orders,
    sellerNotifications,
    latestIncomingNotification,
    dismissLatestNotification,
    markNotificationRead,
    markSellerNotificationsRead,
  } = useOrders();
  // The customer's real orders (header badge, My Orders, tracking); `orders` above is the demo
  // data the seller and admin screens still use.
  const {
    orders: customerOrders,
    activeOrders: customerActiveOrders,
    refresh: refreshCustomerOrders,
  } = useCustomerOrders();
  const {
    orders: sellerOrders,
    newOrderCount: sellerNewOrderCount,
    store: sellerStore,
    stores: sellerStores,
    storesLoading: sellerStoresLoading,
    reloadStores: reloadSellerStores,
    selectStore: selectSellerStore,
  } = useSellerOrders();
  const { activeSeller } = useSeller();
  const { getCustomerLedgersGrouped } = useUdhari();
  const {
    currentAdmin,
    pendingApplicationsCount,
    openSupportCasesCount,
    hasPermission,
    products: adminProducts,
    categories: adminCategories,
    units: adminUnits,
    lastApiError,
    clearApiError,
    refreshAdminData,
    isInitialLoading: isAdminDataLoading,
  } = useAdmin();

  // The screen comes from the URL (src/routing/routes.ts): the portal, each portal's screen, the
  // account screens and Profile. The setters below navigate; the old names are kept.
  const routerLocation = useRouterLocation();
  const navigate = useNavigate();
  const route = useMemo(() => parseRoute(routerLocation.pathname), [routerLocation.pathname]);
  const activePortalRole: UserPortalRole = portalOf(route);
  const customerView: CustomerView = route.kind === 'customer' ? route.view : 'MARKETPLACE';
  const activeTrackingOrderId = route.kind === 'customer' ? route.orderNumber : null;
  const sellerView: SellerViewType = route.kind === 'seller' ? route.view : 'DASHBOARD';
  const adminView: AdminViewType = route.kind === 'admin' ? route.view : 'DASHBOARD';
  const authScreen: AuthScreenType | null = route.kind === 'auth' ? route.screen : null;
  const isProfileOpen = route.kind === 'profile';
  const currentPath = `${routerLocation.pathname}${routerLocation.search}`;
  // The page an account screen or Profile was opened from (absent when the URL was opened directly).
  const returnTo = (routerLocation.state as ReturnState | null)?.from;

  // Each portal reopens on its last screen when you switch back to it.
  const lastPortalPath = useRef<Record<UserPortalRole, string>>({ CUSTOMER: '/', SELLER: sellerPath('DASHBOARD'), ADMIN: adminPath('DASHBOARD') });

  // The partner portal moved from /seller to /partner (and /admin/sellers to /admin/partners):
  // rewrite old links in place.
  useEffect(() => {
    const moved = legacySellerRedirect(routerLocation.pathname);
    if (moved) navigate(`${moved}${routerLocation.search}${routerLocation.hash}`, { replace: true, state: routerLocation.state });
  }, [navigate, routerLocation]);
  useEffect(() => {
    if (route.kind === 'customer' || route.kind === 'seller' || route.kind === 'admin') {
      lastPortalPath.current[portalOf(route)] = currentPath;
    }
  }, [route, currentPath]);

  // A new screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [routerLocation.pathname]);

  // Going to the page already open adds no history entry (e.g. clicking the current portal tab).
  const go = useCallback(
    (path: string, options?: { replace?: boolean }) => {
      if (path !== currentPath) navigate(path, options);
    },
    [navigate, currentPath]
  );
  const setActivePortalRole = useCallback((role: UserPortalRole) => go(lastPortalPath.current[role]), [go]);
  const openOrderTracking = useCallback(
    (orderNumber: string, options?: { replace?: boolean }) => go(orderTrackingPath(orderNumber), options),
    [go]
  );
  const setSellerView = useCallback((view: SellerViewType) => go(sellerPath(view)), [go]);
  const setAdminView = useCallback((view: AdminViewType) => go(adminPath(view)), [go]);

  // Account screens and Profile go back to the page they were opened from (history back, so the
  // browser's Back button and this agree); opened directly, they go home.
  const closeOverlay = useCallback(() => {
    if (returnTo) navigate(-1);
    else navigate('/', { replace: true });
  }, [navigate, returnTo]);
  const setAuthScreen = useCallback(
    (screen: AuthScreenType | null) => {
      if (screen === null) {
        closeOverlay();
      } else if (route.kind === 'auth') {
        // Moving between account screens keeps one history entry and the same page to return to.
        navigate(authPath(screen), { replace: true, state: routerLocation.state });
      } else {
        navigate(authPath(screen), { state: { from: currentPath } satisfies ReturnState });
      }
    },
    [closeOverlay, navigate, route.kind, routerLocation.state, currentPath]
  );
  const setIsProfileOpen = useCallback(
    (open: boolean) => {
      if (!open) closeOverlay();
      else if (route.kind !== 'profile') navigate(PROFILE_PATH, { state: { from: currentPath } satisfies ReturnState });
    },
    [closeOverlay, navigate, route.kind, currentPath]
  );

  const openBecomePartner = useCallback(() => {
    if (route.kind !== 'becomePartner') navigate(BECOME_PARTNER_PATH, { state: { from: currentPath } satisfies ReturnState });
  }, [navigate, route.kind, currentPath]);

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [profileNotice, setProfileNotice] = useState<ProfileNotice | null>(null);
  // Profile → sign in → back to Profile (the login screen returns to the page that opened it).
  const openLoginFromProfile = useCallback(() => setAuthScreen('LOGIN'), [setAuthScreen]);

  // Email/Google accounts need a verified mobile number before the API accepts their orders:
  // ask once per signed-in account (they can choose "Do this later"). Not while an auth screen
  // is open: sign-up runs its own verification step.
  const phonePromptedFor = useRef<string | null>(null);
  useEffect(() => {
    if (
      authScreen === null &&
      authUser &&
      needsPhoneVerification &&
      phonePromptedFor.current !== authUser.uid
    ) {
      phonePromptedFor.current = authUser.uid;
      setAuthScreen('VERIFY_PHONE');
    }
  }, [authScreen, authUser, needsPhoneVerification]);

  // No SMS provider yet (phone OTP off): /verify-phone has nothing to verify. Signed in, the
  // number is saved in Profile; signed out, go to sign-in.
  useEffect(() => {
    if (authScreen !== 'VERIFY_PHONE' || !authFeaturesLoaded || phoneOtpEnabled || authLoading) return;
    navigate(authUser ? PROFILE_PATH : authPath('LOGIN'), { replace: true, state: routerLocation.state });
  }, [authScreen, authFeaturesLoaded, phoneOtpEnabled, authLoading, authUser, navigate, routerLocation.state]);

  // Side Drawer, All Sections Menu & Mobile Sidebar States
  const [isAllSectionsOpen, setIsAllSectionsOpen] = useState(false);
  const [isCustomerDrawerOpen, setIsCustomerDrawerOpen] = useState(false);
  const [isSellerMobileOpen, setIsSellerMobileOpen] = useState(false);
  const [isAdminMobileOpen, setIsAdminMobileOpen] = useState(false);

  // Home section tab (a vertical id from GET /api/catalog/verticals): the one in the URL
  // (/t/:vertical, /cart/:vertical, /checkout/:vertical), else the last one, remembered on this device.
  const [storedVerticalId, setStoredVerticalId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(VERTICAL_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const urlVerticalId = route.kind === 'customer' ? route.vertical : null;
  const activeVerticalId = urlVerticalId ?? storedVerticalId;
  const rememberVertical = useCallback((id: string) => {
    setStoredVerticalId(id);
    try {
      localStorage.setItem(VERTICAL_STORAGE_KEY, id);
    } catch {
      // Remembering the tab is only a convenience.
    }
  }, []);
  useEffect(() => {
    if (urlVerticalId) rememberVertical(urlVerticalId);
  }, [urlVerticalId, rememberVertical]);

  // Customer screens. Home, cart and checkout carry the vertical (the active one unless given).
  const setCustomerView = useCallback(
    (view: CustomerView, verticalId: string | null = activeVerticalId) => {
      if (view === 'MARKETPLACE') go(homePath(verticalId));
      else if (view === 'CART') go(cartPath(verticalId));
      else if (view === 'CHECKOUT') go(checkoutPath(verticalId));
      else go(customerPath(view === 'ORDER_TRACKING' ? 'ORDER_HISTORY' : view));
    },
    [go, activeVerticalId]
  );
  // Below lg (1024px) the customer header is too wide with every control, so the role switcher and
  // the All Sections button live only in the customer drawer there (it offers both).
  // The seller and admin sidebars have their own "All Sections Menu", so the header button can go too.
  const phoneHiddenInCustomer = 'hidden lg:flex';
  // The header cart shows the active tab's cart only; every vertical keeps its own cart.
  const activeCartCount = itemCount(activeVerticalId ?? QUICK_VERTICAL_ID);
  // Which address picker is open: change location, choose a checkout address, or the sign-in prompt.
  const [addressPicker, setAddressPicker] = useState<AddressPickerPurpose | null>(null);
  // After sign-in with several addresses and no default, ask which one to deliver to.
  useEffect(() => {
    if (needsAddressChoice && activePortalRole === 'CUSTOMER') {
      setAddressPicker((current) => current ?? 'signin');
    }
  }, [needsAddressChoice, activePortalRole]);
  // Signing out ends the account-only pickers (sign-in prompt, checkout address).
  useEffect(() => {
    if (!authUser) setAddressPicker((current) => (current === 'location' ? current : null));
  }, [authUser]);
  const locationLabel = location ? formatLocation(location) : 'Add delivery location';

  // Seller notification dropdown
  const [isSellerNotifOpen, setIsSellerNotifOpen] = useState(false);

  // Only an active admin sees admin screens; everyone else gets the access gate.
  const isActiveAdmin = Boolean(currentAdmin.id) && currentAdmin.status !== 'SUSPENDED';
  const showAdminPortal = activePortalRole === 'ADMIN' && !authLoading && isActiveAdmin;

  // An admin URL for a module this admin's role cannot view goes to the dashboard. Only once the
  // admin is known: before that every check fails, and a deep link must not be thrown away.
  useEffect(() => {
    if (route.kind === 'admin' && !authLoading && isActiveAdmin && !hasPermission(adminView, 'view')) {
      navigate(adminPath('DASHBOARD'), { replace: true });
    }
  }, [route.kind, adminView, authLoading, isActiveAdmin, currentAdmin.id, hasPermission, navigate]);

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Back from the email change link (/profile?email=changed, or &error=…): say how it went and
  // tidy the address bar.
  useEffect(() => {
    if (route.kind !== 'profile') return;
    const params = new URLSearchParams(routerLocation.search);
    if (params.get('email') !== 'changed') return;
    setProfileNotice(
      params.has('error')
        ? { tone: 'error', text: 'That email link is invalid or has expired. Please request a new one.' }
        : { tone: 'success', text: 'Your email address is updated.' }
    );
    navigate(PROFILE_PATH, { replace: true, state: routerLocation.state });
  }, [route.kind, routerLocation.search, routerLocation.state, navigate]);

  // Section colours follow the home tab (Quick = emerald, other sections = tangerine); the seller
  // and admin portals use tangerine. The Udhari screens still use hardcoded light colours, so they
  // force the light scheme.
  const { setMode: setThemeMode, setLightOnly } = useTheme();
  useEffect(() => {
    const inPortal = activePortalRole !== 'CUSTOMER';
    setThemeMode(inPortal ? 'food' : brandModeForVertical(activeVerticalId ?? QUICK_VERTICAL_ID));
    setLightOnly(
      (activePortalRole === 'SELLER' && sellerView === 'UDHARI') ||
        (activePortalRole === 'ADMIN' && adminView === 'UDHARI'),
    );
  }, [activePortalRole, activeVerticalId, sellerView, adminView, setThemeMode, setLightOnly]);

  // Choosing a tab opens its page. The home screen's own fallback (the URL's vertical is not offered
  // at this location) replaces the URL; on `/` it only remembers the tab shown.
  const handleSelectVertical = useCallback((id: string) => go(homePath(id)), [go]);
  const handleFallbackVertical = useCallback(
    (id: string) => {
      if (urlVerticalId) navigate(homePath(id), { replace: true });
      else rememberVertical(id);
    },
    [urlVerticalId, navigate, rememberVertical]
  );

  // The drawer and the all-sections menu still name the old Food / Grocery sections;
  // grocery now lives in the Quick section.
  const legacyVerticalId = (legacyVertical?: 'FOOD' | 'GROCERY') =>
    legacyVertical ? (legacyVertical === 'FOOD' ? 'FOOD' : QUICK_VERTICAL_ID) : activeVerticalId;

  // The seller's real queue: new + in-progress orders, and new orders waiting to be accepted.
  const sellerPendingCount = sellerOrders.filter((o) => {
    const group = sellerOrderGroup(o.status);
    return group === 'NEW' || group === 'IN_PROGRESS';
  }).length;
  const incomingOrdersCount = sellerNewOrderCount;
  // Every seller screen works on the signed-in user's real store (SellerContext follows it).
  const sellerScreenStoreName = sellerStore?.name ?? 'Partner portal';

  const unreadSellerNotifs = sellerNotifications.filter((n) => !n.read);
  const sellerHeaderBadgeCount = Math.max(sellerPendingCount, incomingOrdersCount);

  const handleOpenSellerOrderTerminal = (sellerId: string, notifId?: string) => {
    // Notifications name a store; open it only if it is one of the user's own stores.
    if (sellerStores.some((s) => s.id === sellerId)) selectSellerStore(sellerId);
    setSellerView('TERMINAL');
    setIsSellerNotifOpen(false);
    dismissLatestNotification();
    if (notifId) {
      markNotificationRead(notifId);
    }
  };

  const customerLedgers = getCustomerLedgersGrouped('user_cust_1');
  const totalCustomerUdharOwed = customerLedgers.reduce(
    (acc, curr) => acc + curr.profile.outstandingBalancePaise,
    0
  );

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'TZ';

  const isSignedIn = Boolean(authUser);
  // The seller and admin portals are offered only to people who can use them: a signed-in person
  // with a store (or admin support access to one), and an active admin. Everyone else shops.
  const canUseSeller = isSignedIn && sellerStores.length > 0;
  const canUseAdmin = isActiveAdmin;
  // The switcher stays while a portal is open (e.g. the Admins-only screen), to get back to shopping.
  const showPortalSwitcher = canUseSeller || canUseAdmin || activePortalRole !== 'CUSTOMER';
  const customerName = dbProfile?.displayName || authUser?.displayName || '';
  const activeAccountSummary: AuthAccountSummary =
    activePortalRole === 'ADMIN'
      ? {
          isSignedIn,
          // A signed-in non-admin keeps their own name and gets no admin role label.
          name: !isSignedIn ? 'Guest' : isActiveAdmin ? currentAdmin.name : customerName || 'Your account',
          identifier: !isSignedIn
            ? 'Not signed in'
            : isActiveAdmin
            ? currentAdmin.email || currentAdmin.phone
            : authUser?.email || dbProfile?.phone || '',
          roleLabel: isSignedIn && isActiveAdmin ? currentAdmin.role.replace(/_/g, ' ') : null,
          imageUrl: authUser?.image ?? null,
          locationLabel: isSignedIn && isActiveAdmin ? 'All areas' : null,
          initials: !isSignedIn ? 'G' : getInitials(isActiveAdmin ? currentAdmin.name : customerName || 'TZ'),
          portal: 'ADMIN',
        }
      : activePortalRole === 'SELLER'
      ? {
          isSignedIn,
          // The signed-in person, not the store; the role follows their real stores.
          name: isSignedIn ? customerName || 'Tazgo partner' : 'Guest',
          identifier: isSignedIn
            ? authUser?.email || (dbProfile?.phone ? `+91 ${dbProfile.phone}` : authUser?.phoneNumber) || ''
            : 'Not signed in',
          roleLabel: !isSignedIn
            ? null
            : sellerStores.some((s) => s.isOwner)
            ? 'Partner'
            : sellerStores.length > 0
            ? 'Admin (support)'
            : null,
          imageUrl: authUser?.image ?? null,
          locationLabel: sellerStore ? sellerStore.locality || sellerStore.city : null,
          initials: isSignedIn ? getInitials(customerName || 'Tazgo') : 'G',
          portal: 'SELLER',
        }
      : isSignedIn
      ? {
          isSignedIn,
          name: customerName || 'Tazgo customer',
          identifier: authUser?.email || (dbProfile?.phone ? `+91 ${dbProfile.phone}` : authUser?.phoneNumber) || '',
          roleLabel: 'Customer',
          imageUrl: authUser?.image ?? null,
          locationLabel: location ? locationLabel : null,
          initials: getInitials(customerName || 'Tazgo'),
          portal: 'CUSTOMER',
        }
      : {
          isSignedIn,
          name: 'Guest',
          identifier: 'Not signed in',
          roleLabel: null,
          imageUrl: null,
          locationLabel: location ? locationLabel : null,
          initials: 'G',
          portal: 'CUSTOMER',
        };

  if (route.kind === 'notFound') {
    const home = route.portal === 'SELLER' ? sellerPath('DASHBOARD') : route.portal === 'ADMIN' ? adminPath('DASHBOARD') : '/';
    return (
      <NotFoundScreen
        homeLabel={route.portal === 'CUSTOMER' ? 'Go to Tazgo home' : `Go to the ${route.portal === 'SELLER' ? 'partner' : 'admin'} dashboard`}
        onGoHome={() => navigate(home, { replace: true })}
      />
    );
  }

  if (isProfileOpen && authScreen === null) {
    return (
      <ProfileScreen
        notice={profileNotice}
        onBack={() => {
          setProfileNotice(null);
          setIsProfileOpen(false);
        }}
        onRequireLogin={openLoginFromProfile}
      />
    );
  }

  if (route.kind === 'becomePartner') {
    return (
      <BecomePartnerScreen
        onBack={closeOverlay}
        onRequireLogin={openLoginFromProfile}
        onVerifyPhone={() => (phoneOtpEnabled ? setAuthScreen('VERIFY_PHONE') : setIsProfileOpen(true))}
        onOpenPartnerPortal={() => navigate(sellerPath('DASHBOARD'))}
        onApproved={reloadSellerStores}
        hasStore={canUseSeller}
        checkingStore={sellerStoresLoading}
      />
    );
  }

  if (authScreen !== null) {
    return (
      <AuthExperience
        activeScreen={authScreen}
        onChangeScreen={setAuthScreen}
        onReturnToMarketplace={() => setAuthScreen(null)}
        onAuthComplete={(message) => {
          setAuthScreen(null);
          showToast(message);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      {/* Universal Top Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-line shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Brand & Mobile Side Menu Toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Contextual Side Menu Toggle Button */}
            {activePortalRole === 'CUSTOMER' ? (
              <button
                onClick={() => setIsCustomerDrawerOpen(true)}
                className="w-9 h-9 rounded-xl hover:bg-surface-muted text-ink flex items-center justify-center transition-colors cursor-pointer border border-line"
                title="Open Side Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            ) : activePortalRole === 'SELLER' ? (
              <button
                onClick={() => setIsSellerMobileOpen(true)}
                className="md:hidden w-9 h-9 rounded-xl hover:bg-surface-muted text-ink flex items-center justify-center transition-colors cursor-pointer border border-line"
                title="Open Partner Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            ) : showAdminPortal ? (
              <button
                onClick={() => setIsAdminMobileOpen(true)}
                className="md:hidden w-9 h-9 rounded-xl hover:bg-surface-muted text-ink flex items-center justify-center transition-colors cursor-pointer border border-line"
                title="Open Admin Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            ) : null}

            {/* Logo */}
            <button
              onClick={() => {
                if (activePortalRole === 'CUSTOMER') {
                  setCustomerView('MARKETPLACE');
                } else if (activePortalRole === 'SELLER') {
                  setSellerView('DASHBOARD');
                } else {
                  setAdminView('DASHBOARD');
                }
              }}
              className="flex items-center gap-2.5 cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center font-black text-base shadow-xs">
                TZ
              </div>
              <div className="hidden xs:block">
                <span className="font-extrabold text-base sm:text-lg text-ink tracking-tight">
                  Tazgo
                </span>
              </div>
            </button>

            {/* Universal All Sections Menu Trigger */}
            <button
              type="button"
              onClick={() => setIsAllSectionsOpen(true)}
              className={`${phoneHiddenInCustomer} items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-page hover:bg-brand-soft text-ink hover:text-brand-ink border border-line hover:border-brand/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0`}
              title="Open All Sections Menu"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-brand-ink shrink-0" />
              <span className="hidden sm:inline">All Sections</span>
            </button>
          </div>

          {/* MASTER ROLE SWITCHER PILL (Customer vs Seller Portal vs Super Admin) */}
          {showPortalSwitcher && (
          <div
            className={`${activePortalRole === 'CUSTOMER' ? 'hidden lg:inline-flex' : 'inline-flex'} items-center p-1 bg-surface-muted rounded-full border border-line-strong shadow-xs`}
          >
            <button
              onClick={() => setActivePortalRole('CUSTOMER')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activePortalRole === 'CUSTOMER'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Customer</span>
            </button>

            {(canUseSeller || activePortalRole === 'SELLER') && (
            <button
              onClick={() => setActivePortalRole('SELLER')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activePortalRole === 'SELLER'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Partner</span>
              {sellerHeaderBadgeCount > 0 && (
                <span
                  className={`min-w-4 h-4 px-1 rounded-full bg-error-fill text-white text-[10px] font-bold flex items-center justify-center ${
                    incomingOrdersCount > 0 ? 'animate-pulse' : ''
                  }`}
                >
                  {sellerHeaderBadgeCount}
                </span>
              )}
            </button>
            )}

            {(canUseAdmin || activePortalRole === 'ADMIN') && (
            <button
              onClick={() => setActivePortalRole('ADMIN')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activePortalRole === 'ADMIN'
                  ? 'bg-indigo-950 text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Admin</span>
              {pendingApplicationsCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-error-fill text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingApplicationsCount}
                </span>
              )}
            </button>
            )}
          </div>
          )}

          {/* Contextual Header Actions + Account Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {activePortalRole === 'CUSTOMER' ? (
              <>
                {/* Dynamic Location Badge */}
                <button
                  onClick={() => setAddressPicker('location')}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-surface-muted hover:bg-line border border-line rounded-full text-xs font-semibold text-ink transition-all cursor-pointer select-none"
                >
                  <MapPin className="w-3.5 h-3.5 text-brand-ink" />
                  <span className="font-bold truncate max-w-[120px]">{locationLabel}</span>
                  <ChevronDown className="w-3 h-3 text-ink-muted" />
                </button>

                {/* My Udhar Button */}
                <button
                  onClick={() => {
                    setCustomerView('MY_UDHAR');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    customerView === 'MY_UDHAR'
                      ? 'bg-brand text-white border-brand'
                      : 'bg-card text-ink-muted border-line hover:bg-page'
                  }`}
                  title="Mera Udhar Khata"
                >
                  <BookOpen className="w-3.5 h-3.5 text-warning" />
                  <span className="hidden lg:inline">My Udhar</span>
                  {totalCustomerUdharOwed > 0 && (
                    <span className="text-[10px] font-bold text-error bg-error-soft px-1.5 py-0.2 rounded-full">
                      {formatINR(totalCustomerUdharOwed)}
                    </span>
                  )}
                </button>

                {/* My Orders Button */}
                <button
                  onClick={() => {
                    setCustomerView('ORDER_HISTORY');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    customerView === 'ORDER_HISTORY'
                      ? 'bg-brand text-white border-brand'
                      : 'bg-card text-ink-muted border-line hover:bg-page'
                  }`}
                  title="My Orders"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Orders</span>
                  {customerActiveOrders.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-accent text-on-accent text-[10px] font-bold flex items-center justify-center">
                      {customerActiveOrders.length}
                    </span>
                  )}
                </button>

                {/* Cart Button */}
                <button
                  onClick={() => {
                    setCustomerView('CART');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    activeCartCount > 0
                      ? 'bg-brand-soft text-brand-ink border-brand-soft-line'
                      : 'bg-card text-ink-muted border-line'
                  }`}
                  title="Cart for this section"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-brand-ink" />
                  <span>{activeCartCount}</span>
                </button>
              </>
            ) : activePortalRole === 'SELLER' ? (
              /* Seller Portal Header Controls */
              <>
                <span className="hidden lg:inline-block text-xs font-bold text-ink max-w-[180px] truncate">
                  {sellerScreenStoreName}
                </span>

                {/* Seller Order Notification Bell + Dropdown (still demo notifications; hidden on
                    phones so the header fits — the Live Queue badge shows new orders there) */}
                <div className="relative hidden sm:block">
                  <button
                    type="button"
                    onClick={() => setIsSellerNotifOpen((prev) => !prev)}
                    className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                      unreadSellerNotifs.length > 0
                        ? 'bg-warning-soft border-accent text-warning'
                        : 'bg-card border-line text-ink-muted hover:bg-page'
                    }`}
                    title="Incoming Partner Order Notifications"
                    aria-label="Partner order notifications"
                  >
                    <Bell
                      className={`w-4 h-4 ${
                        unreadSellerNotifs.length > 0 ? 'animate-bounce' : ''
                      }`}
                    />
                    {unreadSellerNotifs.length > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-error-fill text-white text-[10px] font-extrabold flex items-center justify-center">
                        {unreadSellerNotifs.length}
                      </span>
                    )}
                  </button>

                  {isSellerNotifOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsSellerNotifOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card rounded-2xl border border-line shadow-2xl z-50 overflow-hidden text-left">
                        <div className="px-4 py-3 bg-page border-b border-line flex items-center justify-between">
                          <div>
                            <p className="text-xs font-extrabold text-ink">
                              Partner Order Notifications
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {unreadSellerNotifs.length} pending acceptance
                            </p>
                          </div>
                          {unreadSellerNotifs.length > 0 && (
                            <button
                              type="button"
                              onClick={() => markSellerNotificationsRead(activeSeller.id)}
                              className="text-[11px] font-bold text-brand-ink hover:underline cursor-pointer"
                            >
                              Mark shop read
                            </button>
                          )}
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-line">
                          {sellerNotifications.length === 0 ? (
                            <div className="p-6 text-center text-xs text-ink-muted">
                              No order notifications yet.
                            </div>
                          ) : (
                            sellerNotifications.slice(0, 8).map((notif) => (
                              <div
                                key={notif.id}
                                className={`p-3.5 transition-colors ${
                                  notif.read ? 'bg-card' : 'bg-warning-soft'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {!notif.read && (
                                        <span className="w-2 h-2 rounded-full bg-error-fill shrink-0" />
                                      )}
                                      <span className="font-mono text-[11px] font-bold text-ink">
                                        {notif.orderNumber}
                                      </span>
                                      <Badge
                                        variant={notif.read ? 'neutral' : 'warning'}
                                        size="sm"
                                      >
                                        {notif.paymentMethod}
                                      </Badge>
                                    </div>
                                    <p className="text-xs font-bold text-ink mt-1 truncate">
                                      {notif.sellerName}
                                    </p>
                                    <p className="text-[11px] text-ink-muted mt-0.5">
                                      {notif.customerName} • {notif.itemsCount}{' '}
                                      {notif.itemsCount === 1 ? 'item' : 'items'} •{' '}
                                      <strong className="text-brand-ink">
                                        {formatINR(notif.totalPaise)}
                                      </strong>
                                    </p>
                                  </div>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() =>
                                      handleOpenSellerOrderTerminal(notif.sellerId, notif.id)
                                    }
                                  >
                                    Accept
                                  </Button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={() => setSellerView('TERMINAL')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    sellerView === 'TERMINAL'
                      ? 'bg-brand text-white border-brand'
                      : 'bg-card text-ink-muted border-line'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Live Queue</span>
                  {sellerPendingCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-error-fill text-white text-[10px] font-bold flex items-center justify-center">
                      {sellerPendingCount}
                    </span>
                  )}
                </button>
              </>
            ) : showAdminPortal ? (
              /* Super Admin Portal Header Controls */
              <AdminHeaderTools onSelectView={setAdminView} />
            ) : null}

            {/* Unified User Profile & Account Dropdown */}
            <AccountDropdown
              account={activeAccountSummary}
              onOpenAuthScreen={(screen) => setAuthScreen(screen)}
              onRequestLogout={() => setIsLogoutModalOpen(true)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onBecomePartner={canUseSeller || isActiveAdmin ? undefined : openBecomePartner}
            />
          </div>
        </div>
      </header>

      {/* Main Body Shell with Sidebars */}
      <div className="flex">
        {/* Persistent Collapsible Sidebar for Admin */}
        {showAdminPortal && (
          <AdminSidebar
            currentView={adminView}
            onSelectView={setAdminView}
            onOpenAllSections={() => setIsAllSectionsOpen(true)}
            isMobileOpen={isAdminMobileOpen}
            onMobileClose={() => setIsAdminMobileOpen(false)}
          />
        )}

        {/* Persistent Collapsible Sidebar for Seller */}
        {activePortalRole === 'SELLER' && (
          <SellerSidebar
            currentView={sellerView}
            onSelectView={setSellerView}
            onOpenAllSections={() => setIsAllSectionsOpen(true)}
            isMobileOpen={isSellerMobileOpen}
            onMobileClose={() => setIsSellerMobileOpen(false)}
          />
        )}

        {/* Primary Content View Area */}
        <main
          className={`flex-1 min-w-0 mx-auto px-4 sm:px-6 pt-6 pb-28 ${
            activePortalRole === 'ADMIN' ? 'max-w-[1600px]' : 'max-w-7xl'
          }`}
        >
          {activePortalRole === 'ADMIN' && authLoading ? (
            <PortalPageSkeleton />
          ) : activePortalRole === 'ADMIN' && !isActiveAdmin ? (
            <AdminAccessGate
              signedInAs={authUser ? authUser.email || dbProfile?.phone || 'this account' : null}
              isSuspended={Boolean(currentAdmin.id) && currentAdmin.status === 'SUSPENDED'}
              onSignIn={() => setAuthScreen('LOGIN')}
              onBackToShopping={() => setActivePortalRole('CUSTOMER')}
            />
          ) : activePortalRole === 'ADMIN' ? (
            /* SUPER ADMIN GOVERNANCE SUITE VIEWS */
            <div className="space-y-4">
              <Breadcrumbs
                items={
                  MASTER_VIEW_KEYS.includes(adminView)
                    ? [
                        { label: 'Admin Suite', onClick: () => setAdminView('DASHBOARD') },
                        {
                          label: 'Masters',
                          onClick: () => setAdminView('MASTER_CATEGORIES'),
                        },
                        { label: ADMIN_VIEW_LABELS[adminView] },
                      ]
                    : [
                        { label: 'Admin Suite', onClick: () => setAdminView('DASHBOARD') },
                        { label: ADMIN_VIEW_LABELS[adminView] },
                      ]
                }
              />

              {lastApiError && (
                <div
                  role="alert"
                  className="bg-error-soft border border-error-line text-error-ink rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium"
                >
                  <span>{lastApiError}</span>
                  <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      clearApiError();
                      void refreshAdminData();
                    }}
                    className="px-2 py-1 rounded-lg hover:bg-error-line/40 text-error-ink font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={clearApiError}
                    className="p-1 rounded-lg hover:bg-error-line/40 text-error-ink cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  </div>
                </div>
              )}

              {isAdminDataLoading ? (
                <PortalPageSkeleton />
              ) : (
                <Suspense fallback={<PortalPageSkeleton />}>
              {adminView === 'DASHBOARD' && (
                <AdminDashboardView onNavigate={setAdminView} />
              )}
              {adminView === 'ANALYTICS' && <AdminAnalyticsView />}
              {adminView === 'VERTICALS' && <AdminVerticalsView />}
              {adminView === 'MASTER_CATEGORIES' && <CategorySubcategoryMasterView />}
              {adminView === 'MASTER_BRANDS' && <BrandMasterView />}
              {adminView === 'MASTER_UNITS' && <UnitMeasurementMasterView />}
              {adminView === 'MASTER_ATTRIBUTES' && <ProductAttributeMasterView />}
              {adminView === 'MASTER_VARIANTS' && <ProductVariantSizeMasterView />}
              {adminView === 'MASTER_ADDONS' && <AddonsCustomizationMasterView />}
              {adminView === 'MASTER_PACKAGING' && <PackagingMasterView />}
              {adminView === 'MASTER_AVAILABILITY' && <AvailabilityStockConfigMasterView />}
              {adminView === 'PRODUCTS' && <AdminProductsView />}
              {adminView === 'APPLICATIONS' && <AdminSellerApplicationsView />}
              {adminView === 'SELLERS' && <AdminSellerDirectoryView />}
              {adminView === 'SAFETY_QUALITY' && <AdminSafetyQualityView />}
              {adminView === 'CUSTOMERS' && <AdminCustomersView />}
              {adminView === 'SELLER_COVERAGE' && <AdminSellerCoverageView />}
              {adminView === 'ORDERS' && <AdminOrdersView />}
              {adminView === 'DELIVERY_FLEET' && <AdminDeliveryFleetView />}
              {adminView === 'OFFERS' && <AdminOffersView />}
              {adminView === 'CMS_BANNERS' && <AdminCmsBannersView />}
              {adminView === 'REVIEWS' && <AdminReviewsView />}
              {adminView === 'BROADCASTS' && <AdminBroadcastsView />}
              {adminView === 'PAYOUTS' && <AdminPayoutsView />}
              {adminView === 'FEE_RULES' && <AdminFeeRulesView />}
              {adminView === 'POLICIES_TAX' && <AdminTaxPoliciesView />}
              {adminView === 'UDHARI' && <AdminUdhariView />}
              {adminView === 'SUPPORT' && <AdminSupportView />}
              {adminView === 'ROLES' && <AdminRolesView />}
              {adminView === 'SETTINGS' && <AdminSettingsView />}
              {adminView === 'AUDIT_LOGS' && <AdminAuditLogsView />}
                </Suspense>
              )}
            </div>
          ) : activePortalRole === 'SELLER' ? (
            /* SELLER MANAGEMENT PORTAL VIEWS */
            <div className="space-y-4">
              <Breadcrumbs
                items={[
                  { label: sellerScreenStoreName, onClick: () => setSellerView('DASHBOARD') },
                  {
                    label:
                      sellerView === 'DASHBOARD'
                        ? 'Store Dashboard'
                        : sellerView === 'ANALYTICS'
                        ? 'Store Analytics'
                        : sellerView === 'TERMINAL'
                        ? 'Live Orders Queue'
                        : sellerView === 'DISPATCH'
                        ? 'Delivery Fleet & Dispatch'
                        : sellerView === 'CATALOG'
                        ? 'Menu & Products'
                        : sellerView === 'INVENTORY'
                        ? 'Inventory & Stock'
                        : sellerView === 'UDHARI'
                        ? 'Customer Udhari Khata'
                        : sellerView === 'SAFETY_QUALITY'
                        ? 'Safety, Quality & Exam'
                        : 'Store Settings',
                  },
                ]}
              />

              <Suspense fallback={<PortalPageSkeleton />}>
              {sellerView === 'DASHBOARD' && (
                <SellerDashboardView
                  onOpenTerminal={() => setSellerView('TERMINAL')}
                  onOpenDispatch={() => setSellerView('DISPATCH')}
                  onOpenAnalytics={() => setSellerView('ANALYTICS')}
                  onRequireAuth={() => setAuthScreen('LOGIN')}
                />
              )}
              {sellerView === 'ANALYTICS' && <SellerAnalyticsView />}
              {sellerView === 'TERMINAL' && <SellerOrdersTerminal onRequireAuth={() => setAuthScreen('LOGIN')} />}
              {sellerView === 'DISPATCH' && <SellerDispatchView />}
              {sellerView === 'CATALOG' && <SellerStoreProductsView mode="CATALOG" onRequireAuth={() => setAuthScreen('LOGIN')} />}
              {sellerView === 'INVENTORY' && <SellerStoreProductsView mode="INVENTORY" onRequireAuth={() => setAuthScreen('LOGIN')} />}
              {sellerView === 'UDHARI' && <SellerUdhariView />}
              {sellerView === 'SAFETY_QUALITY' && <SellerSafetyQualityView />}
              {sellerView === 'SETTINGS' && <SellerSettingsView />}
              </Suspense>
            </div>
          ) : (
            /* CUSTOMER MARKETPLACE VIEWS */
            customerView === 'CART' ? (
              <CartView
                verticalId={activeVerticalId ?? QUICK_VERTICAL_ID}
                onBackToShopping={() => setCustomerView('MARKETPLACE')}
                onProceedToCheckout={() => setCustomerView('CHECKOUT')}
                onChooseLocation={() => setAddressPicker('location')}
                onSwitchVertical={(id) => setCustomerView('CART', id)}
              />
            ) : customerView === 'CHECKOUT' ? (
              <CheckoutView
                verticalId={activeVerticalId ?? QUICK_VERTICAL_ID}
                onBackToCart={() => setCustomerView('CART')}
                onChooseLocation={() => setAddressPicker('checkout')}
                onRequireAuth={(verifyPhone) =>
                  verifyPhone && !phoneOtpEnabled
                    ? setIsProfileOpen(true)
                    : setAuthScreen(verifyPhone ? 'VERIFY_PHONE' : 'LOGIN')
                }
                onOrderSuccess={(orderNumber) => {
                  void refreshCustomerOrders();
                  // Replace checkout: Back from the new order goes to the cart's page, not an empty checkout.
                  openOrderTracking(orderNumber, { replace: true });
                  showToast(`Order ${orderNumber} placed successfully.`);
                }}
              />
            ) : customerView === 'ORDER_TRACKING' && activeTrackingOrderId ? (
              <OrderTrackingView
                orderKey={activeTrackingOrderId}
                onBackToOrders={() => setCustomerView('ORDER_HISTORY')}
                onBackToHome={() => {
                  setCustomerView('MARKETPLACE');
                }}
                onRequireAuth={() => setAuthScreen('LOGIN')}
              />
            ) : customerView === 'ORDER_HISTORY' ? (
              <OrderHistoryView
                onBackToHome={() => {
                  setCustomerView('MARKETPLACE');
                }}
                onTrackOrder={(orderKey) => openOrderTracking(orderKey)}
                onRequireAuth={() => setAuthScreen('LOGIN')}
              />
            ) : customerView === 'MY_UDHAR' ? (
              <CustomerUdharView
                onBackToShopping={() => {
                  setCustomerView('MARKETPLACE');
                }}
              />
            ) : (
              <CustomerHome
                activeVerticalId={activeVerticalId}
                page={route.kind === 'customer' ? route.home : { kind: 'tab' }}
                onSelectVertical={handleSelectVertical}
                onFallbackVertical={handleFallbackVertical}
                onChooseLocation={() => setAddressPicker('location')}
                onOpenCart={() => setCustomerView('CART')}
              />
            )
          )}
        </main>
      </div>

      {/* Customer Side Navigation Drawer */}
      <CustomerDrawer
        isOpen={isCustomerDrawerOpen}
        onClose={() => setIsCustomerDrawerOpen(false)}
        onNavigate={(view, verticalId) => setCustomerView(view, verticalId ?? activeVerticalId)}
        onTrackOrder={(orderId) => openOrderTracking(orderId)}
        onOpenVillageModal={() => setAddressPicker('location')}
        onOpenAllSections={() => setIsAllSectionsOpen(true)}
        onSwitchToSeller={canUseSeller ? (view) => setSellerView(view) : undefined}
        onSwitchToAdmin={canUseAdmin ? () => setAdminView('DASHBOARD') : undefined}
        onBecomePartner={canUseSeller || canUseAdmin ? undefined : openBecomePartner}
      />

      {/* Universal All Sections Directory Menu */}
      <AllSectionsMenuModal
        isOpen={isAllSectionsOpen}
        onClose={() => setIsAllSectionsOpen(false)}
        activePortalRole={activePortalRole}
        customerView={customerView}
        customerVertical={activeVerticalId === 'FOOD' ? 'FOOD' : 'GROCERY'}
        sellerView={sellerView}
        adminView={adminView}
        onNavigateCustomer={(view, vertical) => setCustomerView(view, legacyVerticalId(vertical))}
        onTrackLatestOrder={() => {
          const targetOrder = customerActiveOrders[0] || customerOrders[0];
          if (targetOrder) {
            openOrderTracking(targetOrder.orderNumber);
          } else {
            setCustomerView('ORDER_HISTORY');
          }
        }}
        onOpenVillageModal={() => {
          setActivePortalRole('CUSTOMER');
          setAddressPicker('location');
        }}
        showSeller={canUseSeller}
        showAdmin={canUseAdmin}
        onNavigateSeller={(view) => setSellerView(view)}
        onNavigateAdmin={(view) => setAdminView(view)}
        onOpenAuthScreen={(screen) => {
          setAuthScreen(screen);
        }}
      />

      {/* Location and address picker (change location, checkout address, sign-in prompt) */}
      <AddressPickerModal
        isOpen={addressPicker !== null}
        purpose={addressPicker ?? 'location'}
        onClose={() => setAddressPicker(null)}
      />

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        account={activeAccountSummary}
        onCancel={() => setIsLogoutModalOpen(false)}
        onConfirmLogout={() => {
          void signOutUser();
          setIsLogoutModalOpen(false);
          // The next sign-in may be someone else: it lands on the shopping home, never back in the
          // portal page that was open (the page behind the login screen becomes home), and every
          // portal starts again on its first screen.
          lastPortalPath.current = { CUSTOMER: '/', SELLER: sellerPath('DASHBOARD'), ADMIN: adminPath('DASHBOARD') };
          navigate('/', { replace: true });
          navigate(authPath('LOGIN'), { state: { from: '/' } satisfies ReturnState });
          showToast('Signed out of Tazgo.');
        }}
      />

      {/* Live Seller Order Notification Pop-up Card (Triggered immediately on Customer Order) */}
      {latestIncomingNotification && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-[400px] z-50 bg-card rounded-2xl border-2 border-accent shadow-2xl overflow-hidden animate-slide-up text-left">
          <div className="px-4 py-2.5 bg-warning-soft border-b border-warning-line flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-accent text-on-accent flex items-center justify-center shrink-0 animate-pulse">
                <Bell className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-warning">
                  Live Partner Notification Sent
                </p>
                <p className="text-xs font-extrabold text-ink truncate">
                  {latestIncomingNotification.sellerName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissLatestNotification}
              className="w-6 h-6 rounded-full hover:bg-warning-soft text-warning-ink flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-mono font-bold text-ink">
                  {latestIncomingNotification.orderNumber}
                </p>
                <p className="text-ink-muted mt-0.5">
                  Customer: <strong className="text-ink">{latestIncomingNotification.customerName}</strong> •{' '}
                  {latestIncomingNotification.itemsCount}{' '}
                  {latestIncomingNotification.itemsCount === 1 ? 'item' : 'items'}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-extrabold text-brand-ink">
                  {formatINR(latestIncomingNotification.totalPaise)}
                </p>
                <Badge variant="primary" size="sm">
                  {latestIncomingNotification.paymentMethod}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-error-soft border border-error-line text-[11px] font-semibold text-error-ink">
              <Clock className="w-3.5 h-3.5 text-error shrink-0" />
              <span>
                Accept countdown timer (5:00 min) started on Partner Kitchen &amp; Packing Terminal.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={dismissLatestNotification}>
                Stay Here
              </Button>
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() =>
                  handleOpenSellerOrderTerminal(
                    latestIncomingNotification.sellerId,
                    latestIncomingNotification.id
                  )
                }
              >
                Open Partner Terminal
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-inverse text-white text-xs font-semibold rounded-full shadow-2xl animate-fade-in border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-green-300" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
    <Suspense fallback={<PageSkeleton />}>
      <AuthProvider>
        <CustomerOrdersProvider>
        <LocationProvider>
          <SellerProvider>
          <SellerOrdersProvider>
            <SafetyProvider>
              <UdhariProvider>
                <CartProvider>
                  <OrderProvider>
                    <AdminProvider>
                      <MainMarketplaceApp />
                    </AdminProvider>
                  </OrderProvider>
                </CartProvider>
              </UdhariProvider>
            </SafetyProvider>
          </SellerOrdersProvider>
          </SellerProvider>
        </LocationProvider>
        </CustomerOrdersProvider>
      </AuthProvider>
    </Suspense>
    </ThemeProvider>
  );
}
