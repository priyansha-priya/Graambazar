/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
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
  QUICK_VERTICAL_ID,
  BECOME_PARTNER_PATH,
  sellerPath,
  legacySellerRedirect,
  type CustomerView,
  type ReturnState,
  type UserPortalRole,
} from './routing/routes';
import { NotFoundScreen } from './routing/NotFoundScreen';
import { accountKindOf, homePathOf, LANDING_KEY, landingPathOf, mayOpen, type AccountKind } from './routing/access';
import { ChevronDown, X } from 'lucide-react';
import { Tz } from './components/ui/TzIcon';

// Contexts & Constants
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { formatLocation, LocationProvider, useLocation } from './contexts/LocationContext';
import { CartProvider, useCart } from './contexts/CartContext';
import { OrderProvider } from './contexts/OrderContext';
import { useCustomerOrders } from './features/orders/useCustomerOrders';
import { SellerOrdersProvider, useSellerOrders } from './contexts/SellerOrdersContext';
import { sellerOrderGroup } from './types/sellerOrders';
import { SellerProvider } from './contexts/SellerContext';
import { UdhariProvider } from './contexts/UdhariContext';
import { AdminProvider, useAdmin } from './contexts/AdminContext';
import { SafetyProvider } from './contexts/SafetyContext';
import { ThemeProvider, brandModeForVertical, useTheme } from './contexts/ThemeContext';

// Design System & Layout Components
import { Button } from './components/ui/Button';
import { Breadcrumbs } from './components/layout/Breadcrumbs';
import { CustomerDrawer } from './components/layout/CustomerDrawer';
import { CustomerBottomNav, type CustomerTab } from './components/layout/CustomerBottomNav';
import { OrderSuccessScreen } from './features/checkout/OrderSuccessScreen';
import { SearchView } from './features/search/SearchView';
import { SellerSidebar, SellerViewType } from './components/layout/SellerSidebar';
import { AdminSidebar, AdminViewType, MASTER_VIEW_KEYS } from './components/layout/AdminSidebar';
import { AllSectionsMenuModal } from './components/layout/AllSectionsMenuModal';

// Customer Feature Views
import { AddressPickerModal, type AddressPickerPurpose } from './features/addresses/AddressPickerModal';
import { CustomerHome } from './features/verticals/CustomerHome';
import { LiveOrdersSkeleton, PortalPageSkeleton } from './components/feedback/Skeletons';
import { AdminViewGate } from './features/admin/AdminViewGate';
import { FullScreenLoader } from './components/feedback/TazgoLoader';
import { BrandGlyph, BrandLogo } from './components/ui/BrandLogo';
import { LegalLinks } from './features/legal/LegalLinks';
const LegalScreen = lazy(() => import('./features/legal/LegalScreen').then((module) => ({ default: module.LegalScreen })));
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
const AvailabilityStockConfigMasterView = lazy(() => import('./features/admin/masters/AvailabilityStockConfigMasterView').then((module) => ({ default: module.AvailabilityStockConfigMasterView })));

// Authentication UI Suite (Design / UI Layer)
const AuthExperience = lazy(() => import('./features/auth/AuthExperience').then((module) => ({ default: module.AuthExperience })));
import { AccountDropdown } from './features/auth/components/AccountDropdown';
import { ProfileScreen, type ProfileNotice } from './features/profile/ProfileScreen';
import { BecomePartnerScreen } from './features/partnerSignup/BecomePartnerScreen';
import { partnerMenuEntry, usePartnerRegistration } from './features/partnerSignup/usePartnerRegistration';
import { LogoutConfirmModal } from './features/auth/components/LogoutConfirmModal';
import { AuthAccountSummary, AuthScreenType } from './features/auth/types';

import { SellerOrderBell } from './features/seller/components/SellerOrderBell';
import { OrderAlertBanner } from './features/seller/components/OrderAlertBanner';
import { PartnerPhoneBar } from './features/seller/components/PartnerPhoneBar';
import { onForegroundPush, pushConfigured } from './lib/push';
import { queryKeys } from './lib/queryKeys';
import { TopNotice } from './components/feedback/TopNotice';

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
  BROADCASTS: 'Notifications & Broadcasts',
  PAYOUTS: 'Payments, Refunds & Partner Payouts',
  FEE_RULES: 'Fee Rules & Shadow Pilot',
  POLICIES_TAX: 'Tax / GST & Cancellation Policies',
  UDHARI: 'Udhari Credit Oversight',
  SUPPORT: 'Disputes & Customer Support',
  ROLES: 'Admin Users & Roles',
  SETTINGS: 'Platform Settings',
  AUDIT_LOGS: 'Audit Log',
};


const VERTICAL_STORAGE_KEY = 'grambazaar_vertical';

function MainMarketplaceApp() {
  const { authUser, dbProfile, authLoading, needsPhoneVerification, phoneOtpEnabled, authFeaturesLoaded, signOutUser } =
    useAuth();
  const { location, needsAddressChoice } = useLocation();
  const { itemCount } = useCart();
  // The customer's real orders (header badge, My Orders, tracking).
  const {
    orders: customerOrders,
    activeOrders: customerActiveOrders,
    refresh: refreshCustomerOrders,
  } = useCustomerOrders();
  const {
    orders: sellerOrders,
    store: sellerStore,
    stores: sellerStores,
    storesLoading: sellerStoresLoading,
    reloadStores: reloadSellerStores,
  } = useSellerOrders();
  const {
    currentAdmin,
    pendingApplicationsCount,
    openSupportCasesCount,
    hasPermission,
    lastApiError,
    clearApiError,
    refreshAdminData,
    isInitialLoading: isAdminDataLoading,
  } = useAdmin();

  // The screen comes from the URL (src/routing/routes.ts): the portal, each portal's screen, the
  // account screens and Profile. The setters below navigate; the old names are kept.
  const routerLocation = useRouterLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
  const returnToPartnerSignup = Boolean(
    returnTo && parseRoute(returnTo.split(/[?#]/)[0] || '/').kind === 'becomePartner',
  );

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
  // The phone tab bar shows on the customer pages that have no pay bar of their own.
  const customerTab: CustomerTab | null =
    customerView === 'MARKETPLACE' ? 'HOME'
    : customerView === 'SEARCH' ? 'SEARCH'
    : customerView === 'ORDER_HISTORY' || customerView === 'ORDER_TRACKING' ? 'ORDERS'
    : null;
  const showCustomerTabs = route.kind === 'customer' && customerTab !== null;
  const selectCustomerTab = (tab: CustomerTab) => {
    if (tab === 'HOME') setCustomerView('MARKETPLACE');
    else if (tab === 'SEARCH') setCustomerView('SEARCH');
    else if (tab === 'ORDERS') setCustomerView('ORDER_HISTORY');
    else if (authUser) setIsProfileOpen(true);
    else setAuthScreen('LOGIN');
  };

  // Seller notification dropdown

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

  // Each account sees only its own area (src/routing/access.ts): customers shop, partners run
  // their store, admins use the admin area; only a super admin may open every area.
  const resolvedKind = accountKindOf({
    authLoading,
    signedIn: Boolean(authUser),
    role: dbProfile?.role,
    storesLoading: sellerStoresLoading,
    storeCount: sellerStores.length,
  });
  // A reload of the same account (profile saved, stores reloaded) keeps its known area meanwhile,
  // so nothing jumps; only a new sign-in waits for the role and stores.
  const knownKind = useRef<{ uid: string; kind: AccountKind } | null>(null);
  if (resolvedKind !== 'LOADING' && authUser) knownKind.current = { uid: authUser.uid, kind: resolvedKind };
  const accountKind: AccountKind =
    resolvedKind === 'LOADING' && authUser && knownKind.current?.uid === authUser.uid ? knownKind.current.kind : resolvedKind;
  const isSuperAdmin = accountKind === 'SUPER_ADMIN';
  const routeAllowed = mayOpen(accountKind, route);
  // Profile keeps the customer tab bar when it was opened from the customer side (or, opened
  // directly, by a guest or customer account); a Partner or Admin gets their own Profile without it.
  const profileReturnPortal = returnTo ? portalOf(parseRoute(returnTo.split(/[?#]/)[0] || '/')) : null;
  const showProfileTabs =
    mayOpen(accountKind, parseRoute('/')) &&
    (profileReturnPortal ? profileReturnPortal === 'CUSTOMER' : accountKind === 'CUSTOMER' || accountKind === 'GUEST');

  // The sidebar's partner entry follows the customer's registration (reloaded on leaving that page).
  const partnerRegistration = usePartnerRegistration(
    accountKind === 'CUSTOMER' && !needsPhoneVerification,
    route.kind === 'becomePartner'
  );
  const partnerEntry = partnerMenuEntry(partnerRegistration);

  // Right after signing in: the page the sign-in screen was opened from when it is in this
  // account's area, otherwise its home. Google sign-in comes back with a page load, so it leaves
  // the page to land from in sessionStorage.
  const pendingLanding = useRef<string | null>(null);
  /** The landing came back from Google: a guest then means that sign-in did not finish. */
  const landingFromGoogle = useRef(false);
  if (pendingLanding.current === null) {
    try {
      const stored = sessionStorage.getItem(LANDING_KEY);
      if (stored) {
        sessionStorage.removeItem(LANDING_KEY);
        pendingLanding.current = stored;
        landingFromGoogle.current = true;
      }
    } catch {
      // Landing on the right page is a convenience.
    }
  }
  // One effect, so a landing and the area check never both navigate in the same update. A page
  // outside the account's area goes to its home; a guest opening a partner or admin page signs in
  // first.
  /** The first known account of this page load (null until then). */
  const firstKind = useRef<AccountKind | null>(null);
  useEffect(() => {
    if (accountKind === 'LOADING') return;
    // A super admin may open every area, so opening the site's root goes to their own dashboard;
    // the View switch still opens the shopping side.
    const opening = firstKind.current === null;
    firstKind.current ??= accountKind;
    if (opening && pendingLanding.current === null && accountKind === 'SUPER_ADMIN' && currentPath === '/') {
      navigate(homePathOf(accountKind), { replace: true });
      return;
    }
    if (pendingLanding.current !== null) {
      // Still on the sign-in screen, or the new session has not reached the app yet.
      if (route.kind === 'auth') return;
      if (accountKind === 'GUEST' && !landingFromGoogle.current) return;
      landingFromGoogle.current = false;
      if (accountKind === 'GUEST') pendingLanding.current = null;
    }
    if (pendingLanding.current !== null) {
      const target = landingPathOf(accountKind, pendingLanding.current);
      pendingLanding.current = null;
      if (target !== currentPath) {
        navigate(target, { replace: true });
        return;
      }
    }
    if (routeAllowed) return;
    if (accountKind === 'GUEST') {
      navigate('/', { replace: true });
      navigate(authPath('LOGIN'), { state: { from: currentPath } satisfies ReturnState });
    } else {
      navigate(homePathOf(accountKind), { replace: true });
    }
  }, [accountKind, route.kind, routeAllowed, currentPath, navigate]);

  /** Super admin only: the Customer / Partner / Admin View switch in the side menus. */
  const switchPortal = isSuperAdmin ? setActivePortalRole : undefined;

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  // Optional "View" link on the toast (push notifications that arrive while Tazgo is open).
  const [toastLink, setToastLink] = useState<string | null>(null);
  // The order just placed: its success screen shows, then the order page opens.
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);

  // TopNotice hides the toast itself (time by length, paused while touched); a new one restarts it.
  const showToast = (msg: string, link: string | null = null) => {
    setToastMessage(msg);
    setToastLink(link);
  };

  // Push notifications that arrive while Tazgo is open: a toast instead of a system
  // notification, and the order lists it is about refresh at once.
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const pushUserId = authUser?.uid ?? null;
  useEffect(() => {
    if (!pushConfigured || !pushUserId) return undefined;
    return onForegroundPush((push) => {
      showToastRef.current(push.body ? `${push.title}: ${push.body}` : push.title, push.url);
      if (push.url.startsWith('/partner')) void queryClient.invalidateQueries({ queryKey: ['seller'] });
      if (push.url.startsWith('/orders')) void queryClient.invalidateQueries({ queryKey: queryKeys.customerOrders(pushUserId) });
    });
  }, [pushUserId, queryClient]);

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

  // data-mode still follows the home tab, but every section now shares one brand (tokens.css has no
  // per-mode colours). The Udhari screens still use hardcoded light colours, so they force the
  // light scheme.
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
  // The seller's real queue: new + in-progress orders, and new orders waiting to be accepted.
  const sellerPendingCount = sellerOrders.filter((o) => {
    const group = sellerOrderGroup(o.status);
    return group === 'NEW' || group === 'IN_PROGRESS';
  }).length;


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

  // Public pages for every account (and the Google consent screen): never wait for the sign-in check.
  if (route.kind === 'legal') {
    return (
      <Suspense fallback={<FullScreenLoader />}>
        <LegalScreen page={route.page} />
      </Suspense>
    );
  }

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
    const profile = (
      <ProfileScreen
        notice={profileNotice}
        onPhoneSaved={returnToPartnerSignup ? closeOverlay : undefined}
        onBack={() => {
          setProfileNotice(null);
          setIsProfileOpen(false);
        }}
        onRequireLogin={openLoginFromProfile}
      />
    );
    if (!showProfileTabs) return profile;
    return (
      // Room for the phone tab bar under the page (64 px + safe area); none from 768 px up.
      <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {profile}
        <CustomerBottomNav
          active="ACCOUNT"
          activeOrderCount={customerActiveOrders.length}
          signedIn={Boolean(authUser)}
          onSelect={(tab) => { if (tab !== 'ACCOUNT') selectCustomerTab(tab); }}
        />
      </div>
    );
  }

  // A page outside this account's area is never drawn: the effect above is sending it home. Until
  // the account (and a signed-in account's role and stores) is known, no area is drawn either.
  if (!routeAllowed || (accountKind === 'LOADING' && route.kind !== 'auth')) return <FullScreenLoader />;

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
        onSubmitted={() => {
          navigate('/', { replace: true });
          showToast("Registration sent. We'll let you know once our team has checked it.");
        }}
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
          pendingLanding.current = returnTo ?? '/';
          landingFromGoogle.current = false;
          setAuthScreen(null);
          showToast(message);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      {/* Universal Top Header */}
      {/* viewport-fit=cover (index.html): the header pads itself below a notch or status bar. */}
      <header className="sticky top-0 z-40 bg-card border-b border-line shadow-xs pt-[env(safe-area-inset-top)]">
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
                <Tz.Menu className="w-5 h-5" />
              </button>
            ) : activePortalRole === 'SELLER' ? (
              <button
                onClick={() => setIsSellerMobileOpen(true)}
                className="md:hidden w-11 h-11 -ml-1 rounded-full hover:bg-surface-muted text-ink flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Open partner menu"
                aria-expanded={isSellerMobileOpen}
              >
                <Tz.Menu className="w-5 h-5" />
              </button>
            ) : showAdminPortal ? (
              <button
                onClick={() => setIsAdminMobileOpen(true)}
                className="md:hidden w-11 h-11 -ml-1 rounded-full hover:bg-surface-muted text-ink flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Open admin menu"
                aria-expanded={isAdminMobileOpen}
              >
                <Tz.Menu className="w-5 h-5" />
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
              {/* Phones: the square mark. From 640 px: the full wordmark. */}
              <BrandLogo variant="mark" size={36} className="sm:hidden" />
              <span className="hidden sm:inline-flex">
                <BrandLogo size={30} />
              </span>
            </button>

            {/* Universal All Sections Menu Trigger */}
            <button
              type="button"
              onClick={() => setIsAllSectionsOpen(true)}
              className={`${phoneHiddenInCustomer} items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-page hover:bg-brand-soft text-ink hover:text-brand-ink border border-line hover:border-brand/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0`}
              title="Open All Sections Menu"
            >
              <BrandGlyph.AllSections className="w-4 h-4 text-brand-ink" />
              <span className="hidden sm:inline">All Sections</span>
            </button>
          </div>

          {/* Contextual Header Actions + Account Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {activePortalRole === 'CUSTOMER' ? (
              <>
                {/* Dynamic Location Badge */}
                <button
                  onClick={() => setAddressPicker('location')}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-surface-muted hover:bg-line border border-line rounded-lg text-xs font-semibold text-ink transition-all cursor-pointer select-none"
                >
                  <Tz.Location className="w-4 h-4 text-brand-ink" />
                  <span className="font-bold truncate max-w-[120px]">{locationLabel}</span>
                  <ChevronDown className="w-3 h-3 text-ink-muted" />
                </button>

                {/* Search (phones use the bottom bar's Search tab) */}
                <button
                  onClick={() => setCustomerView('SEARCH')}
                  aria-current={customerView === 'SEARCH' ? 'page' : undefined}
                  className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 pointer-coarse:min-h-11 rounded-lg pointer-coarse:rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    customerView === 'SEARCH'
                      ? 'bg-brand text-on-brand border-brand'
                      : 'bg-card text-ink-muted border-line hover:bg-page'
                  }`}
                  aria-label="Search"
                >
                  <Tz.Search className="w-4 h-4" />
                  <span className="hidden lg:inline">Search</span>
                </button>

                {/* My Orders Button (phones use the bottom bar's Orders tab) */}
                <button
                  onClick={() => {
                    setCustomerView('ORDER_HISTORY');
                  }}
                  aria-current={customerView === 'ORDER_HISTORY' ? 'page' : undefined}
                  className={`hidden md:flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 pointer-coarse:min-h-11 rounded-lg pointer-coarse:rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    customerView === 'ORDER_HISTORY'
                      ? 'bg-brand text-on-brand border-brand'
                      : 'bg-card text-ink-muted border-line hover:bg-page'
                  }`}
                  title="My Orders"
                >
                  <Tz.Orders className="w-4 h-4" />
                  <span className="hidden lg:inline">Orders</span>
                  {customerActiveOrders.length > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent text-xs leading-none font-bold flex items-center justify-center">
                      {customerActiveOrders.length}
                    </span>
                  )}
                </button>

                {/* Cart Button */}
                <button
                  onClick={() => {
                    setCustomerView('CART');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 pointer-coarse:min-h-11 rounded-lg pointer-coarse:rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                    activeCartCount > 0
                      ? 'bg-brand-soft text-brand-ink border-brand-soft-line'
                      : 'bg-card text-ink-muted border-line'
                  }`}
                  title="Cart for this section"
                  aria-label={`Cart, ${activeCartCount} ${activeCartCount === 1 ? 'item' : 'items'}`}
                >
                  <Tz.Cart className="w-4 h-4 text-brand-ink" />
                  <span>{activeCartCount}</span>
                </button>
              </>
            ) : activePortalRole === 'SELLER' ? (
              /* Seller Portal Header Controls */
              <>
                {/* New orders waiting to be accepted (on phones the bottom bar's Orders tab shows the count) */}
                <SellerOrderBell onOpenQueue={() => setSellerView('TERMINAL')} />

                <button
                  onClick={() => setSellerView('TERMINAL')}
                  aria-label={sellerPendingCount > 0 ? `Live orders, ${sellerPendingCount} open` : 'Live orders'}
                  className={`hidden md:flex items-center gap-1.5 h-9 pointer-coarse:h-11 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    sellerView === 'TERMINAL'
                      ? 'bg-brand-soft text-brand-ink border-brand-soft-line'
                      : 'bg-card text-ink-muted border-line hover:bg-surface-muted'
                  }`}
                >
                  <Tz.Pending className="w-4 h-4" />
                  <span className="hidden sm:inline">Live orders</span>
                  {sellerPendingCount > 0 && (
                    <span className="min-w-5 h-5 px-1 rounded-full bg-error-fill text-white text-xs font-semibold flex items-center justify-center tabular-nums">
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
            onSwitchPortal={switchPortal}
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
            onSwitchPortal={switchPortal}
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
                        { label: 'Admin', onClick: () => setAdminView('DASHBOARD') },
                        {
                          label: 'Masters',
                          onClick: () => setAdminView('MASTER_CATEGORIES'),
                        },
                        { label: ADMIN_VIEW_LABELS[adminView] },
                      ]
                    : [
                        { label: 'Admin', onClick: () => setAdminView('DASHBOARD') },
                        { label: ADMIN_VIEW_LABELS[adminView] },
                      ]
                }
              />

              {lastApiError && (
                <div
                  role="alert"
                  className="bg-error-soft border border-error-line text-error-ink rounded-xl pl-4 pr-1 py-1 flex items-center justify-between gap-3 text-xs font-medium"
                >
                  <span>{lastApiError}</span>
                  <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      clearApiError();
                      void refreshAdminData();
                    }}
                    className="h-10 px-3 pointer-coarse:h-11 rounded-xl hover:bg-error-line/40 text-error-ink font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={clearApiError}
                    className="h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11 inline-flex items-center justify-center rounded-lg hover:bg-error-line/40 text-error-ink cursor-pointer"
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
                <AdminViewGate view={adminView}>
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
                </AdminViewGate>
                </Suspense>
              )}
            </div>
          ) : activePortalRole === 'SELLER' ? (
            /* SELLER MANAGEMENT PORTAL VIEWS */
            <div className="space-y-4">
              <OrderAlertBanner onOpenOrders={() => setSellerView('TERMINAL')} onOrdersPage={sellerView === 'TERMINAL'} />
              <Breadcrumbs
                items={[
                  { label: 'Partner portal', onClick: () => setSellerView('DASHBOARD') },
                  {
                    label:
                      sellerView === 'DASHBOARD'
                        ? 'Store Dashboard'
                        : sellerView === 'ANALYTICS'
                        ? 'Store Analytics'
                        : sellerView === 'TERMINAL'
                        ? 'Live Orders'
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

              <Suspense fallback={sellerView === 'TERMINAL' ? <LiveOrdersSkeleton /> : <PortalPageSkeleton />}>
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
              <PartnerPhoneBar currentView={sellerView} onSelectView={setSellerView} />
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
                  // The order page opens at once behind the success screen (so Back behaves as before);
                  // replace checkout: Back from the new order goes to the cart's page, not an empty checkout.
                  openOrderTracking(orderNumber, { replace: true });
                  setPlacedOrderNumber(orderNumber);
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
            ) : customerView === 'SEARCH' ? (
              <SearchView onChooseLocation={() => setAddressPicker('location')} />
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
              <>
                <CustomerHome
                  activeVerticalId={activeVerticalId}
                  page={route.kind === 'customer' ? route.home : { kind: 'tab' }}
                  onSelectVertical={handleSelectVertical}
                  onFallbackVertical={handleFallbackVertical}
                  onChooseLocation={() => setAddressPicker('location')}
                  onOpenCart={() => setCustomerView('CART')}
                />
                {/* Legal links at the foot of the home (Google's OAuth review looks for them here). */}
                <footer className="mx-auto mt-8 flex max-w-7xl flex-wrap items-center justify-between gap-x-4 border-t border-line px-4 pt-2 pb-6 text-xs text-ink-subtle">
                  <LegalLinks />
                  <span>&copy; {new Date().getFullYear()} Tazgo</span>
                </footer>
              </>
            )
          )}
        </main>
      </div>

      {/* Phone tab bar on the customer pages (cart and checkout have their own pay bar) */}
      {showCustomerTabs && (
        <CustomerBottomNav
          active={customerTab}
          activeOrderCount={customerActiveOrders.length}
          signedIn={Boolean(authUser)}
          onSelect={selectCustomerTab}
        />
      )}

      {placedOrderNumber && (
        <OrderSuccessScreen
          orderNumber={placedOrderNumber}
          onDone={() => setPlacedOrderNumber(null)}
        />
      )}

      {/* Customer Side Navigation Drawer */}
      <CustomerDrawer
        isOpen={isCustomerDrawerOpen}
        onClose={() => setIsCustomerDrawerOpen(false)}
        onNavigate={(view, verticalId) => setCustomerView(view, verticalId ?? activeVerticalId)}
        onTrackOrder={(orderId) => openOrderTracking(orderId)}
        onOpenVillageModal={() => setAddressPicker('location')}
        onOpenAllSections={() => setIsAllSectionsOpen(true)}
        onSwitchPortal={switchPortal}
        onBecomePartner={accountKind === 'CUSTOMER' || accountKind === 'GUEST' ? openBecomePartner : undefined}
        partnerEntry={partnerEntry}
      />

      {/* Universal All Sections Directory Menu */}
      <AllSectionsMenuModal
        isOpen={isAllSectionsOpen}
        onClose={() => setIsAllSectionsOpen(false)}
        activePortalRole={activePortalRole}
        customerView={customerView}
        customerVerticalId={activeVerticalId ?? QUICK_VERTICAL_ID}
        sellerView={sellerView}
        adminView={adminView}
        onNavigateCustomer={(view, verticalId) => setCustomerView(view, verticalId ?? activeVerticalId)}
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
        showCustomer={accountKind !== 'PARTNER' && accountKind !== 'ADMIN'}
        showSeller={isSuperAdmin || (accountKind === 'PARTNER' && canUseSeller)}
        showAdmin={isSuperAdmin || accountKind === 'ADMIN'}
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

      {/* Notification Toast */}
      {/* Notification Toast: drops in at the top like a phone banner (over the header on phones,
          below it on wider screens, top-right), the same place in every portal. */}
      {toastMessage && (
        <TopNotice
          message={toastMessage}
          onDone={() => setToastMessage(null)}
          action={toastLink ? { label: 'View', onClick: () => { setToastMessage(null); navigate(toastLink); } } : undefined}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
    <Suspense fallback={<FullScreenLoader />}>
      <AuthProvider>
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
      </AuthProvider>
    </Suspense>
    </ThemeProvider>
  );
}
