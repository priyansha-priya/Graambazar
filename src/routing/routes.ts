/**
 * The app's URLs: every portal screen, customer screen, account screen and Profile has a path.
 * `parseRoute` turns a pathname into the screen to show; the `*Path` helpers build paths.
 * Inner screens (home tabs, shop menus, quick category / item pages) still use state.
 */
import type { SellerViewType } from '../components/layout/SellerSidebar';
import type { AdminModuleKey } from '../types/admin';
import type { AuthScreenType } from '../features/auth/types';

export type UserPortalRole = 'CUSTOMER' | 'SELLER' | 'ADMIN';
export type CustomerView = 'MARKETPLACE' | 'CART' | 'CHECKOUT' | 'ORDER_TRACKING' | 'ORDER_HISTORY' | 'MY_UDHAR';

const SELLER_SEGMENTS: Record<SellerViewType, string> = {
  DASHBOARD: '',
  ANALYTICS: 'analytics',
  TERMINAL: 'orders',
  DISPATCH: 'runners',
  CATALOG: 'products',
  INVENTORY: 'stock',
  UDHARI: 'udhari',
  SAFETY_QUALITY: 'safety',
  SETTINGS: 'settings',
};

const ADMIN_SEGMENTS: Record<AdminModuleKey, string> = {
  DASHBOARD: '',
  ANALYTICS: 'analytics',
  VERTICALS: 'verticals',
  MASTER_CATEGORIES: 'masters/categories',
  MASTER_BRANDS: 'masters/brands',
  MASTER_UNITS: 'masters/units',
  MASTER_ATTRIBUTES: 'masters/attributes',
  MASTER_VARIANTS: 'masters/variants',
  MASTER_ADDONS: 'masters/addons',
  MASTER_PACKAGING: 'masters/packaging',
  MASTER_AVAILABILITY: 'masters/availability',
  PRODUCTS: 'products',
  APPLICATIONS: 'applications',
  SELLERS: 'sellers',
  SAFETY_QUALITY: 'safety',
  SELLER_COVERAGE: 'coverage',
  ORDERS: 'orders',
  CUSTOMERS: 'customers',
  DELIVERY_FLEET: 'fleet',
  OFFERS: 'offers',
  CMS_BANNERS: 'banners',
  BROADCASTS: 'broadcasts',
  REVIEWS: 'reviews',
  FEE_RULES: 'fee-rules',
  PAYOUTS: 'payouts',
  POLICIES_TAX: 'tax-policies',
  UDHARI: 'udhari',
  SUPPORT: 'support',
  ROLES: 'roles',
  SETTINGS: 'settings',
  AUDIT_LOGS: 'audit-logs',
};

const AUTH_PATHS: Record<AuthScreenType, string> = {
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_PHONE: '/verify-phone',
};

/** Customer screens that have a fixed path (tracking is /orders/:orderNumber). */
const CUSTOMER_PATHS: Record<Exclude<CustomerView, 'ORDER_TRACKING'>, string> = {
  MARKETPLACE: '/',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ORDER_HISTORY: '/orders',
  MY_UDHAR: '/udhar',
};

export const PROFILE_PATH = '/profile';

const join = (base: string, segment: string) => (segment ? `${base}/${segment}` : base);

export const sellerPath = (view: SellerViewType) => join('/seller', SELLER_SEGMENTS[view]);
export const adminPath = (view: AdminModuleKey) => join('/admin', ADMIN_SEGMENTS[view]);
export const authPath = (screen: AuthScreenType) => AUTH_PATHS[screen];
export const orderTrackingPath = (orderNumber: string) => `/orders/${encodeURIComponent(orderNumber)}`;
export const customerPath = (view: Exclude<CustomerView, 'ORDER_TRACKING'>) => CUSTOMER_PATHS[view];

export type ParsedRoute =
  | { kind: 'customer'; view: CustomerView; orderNumber: string | null }
  | { kind: 'seller'; view: SellerViewType }
  | { kind: 'admin'; view: AdminModuleKey }
  | { kind: 'auth'; screen: AuthScreenType }
  | { kind: 'profile' }
  | { kind: 'notFound'; portal: UserPortalRole };

const findKey = <K extends string>(segments: Record<K, string>, segment: string): K | undefined =>
  (Object.keys(segments) as K[]).find((key) => segments[key] === segment);

/** The screen for a pathname (trailing slashes ignored). Unknown paths are `notFound`. */
export function parseRoute(pathname: string): ParsedRoute {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/seller' || path.startsWith('/seller/')) {
    const view = findKey(SELLER_SEGMENTS, path.slice('/seller'.length).replace(/^\//, ''));
    return view ? { kind: 'seller', view } : { kind: 'notFound', portal: 'SELLER' };
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    const view = findKey(ADMIN_SEGMENTS, path.slice('/admin'.length).replace(/^\//, ''));
    return view ? { kind: 'admin', view } : { kind: 'notFound', portal: 'ADMIN' };
  }

  const auth = findKey(AUTH_PATHS, path);
  if (auth) return { kind: 'auth', screen: auth };
  if (path === PROFILE_PATH) return { kind: 'profile' };

  const customer = findKey(CUSTOMER_PATHS, path);
  if (customer) return { kind: 'customer', view: customer, orderNumber: null };
  const tracking = /^\/orders\/([^/]+)$/.exec(path);
  if (tracking) {
    return { kind: 'customer', view: 'ORDER_TRACKING', orderNumber: decodeURIComponent(tracking[1]) };
  }
  return { kind: 'notFound', portal: 'CUSTOMER' };
}

/** The portal a route belongs to (account screens and Profile count as the customer side). */
export function portalOf(route: ParsedRoute): UserPortalRole {
  if (route.kind === 'seller') return 'SELLER';
  if (route.kind === 'admin') return 'ADMIN';
  if (route.kind === 'notFound') return route.portal;
  return 'CUSTOMER';
}

/**
 * Old links that used query strings: `/?auth=reset-password&token=…` (the reset email) and
 * `/?profile=email-changed` (the email change link). Returns the new path with the rest of the
 * query, or null when the URL is not an old link.
 */
export function legacyRedirect(pathname: string, search: string): string | null {
  if (pathname !== '/' && pathname !== '') return null;
  const params = new URLSearchParams(search);
  let target: string | null = null;
  if (params.get('auth') === 'reset-password') {
    params.delete('auth');
    target = AUTH_PATHS.RESET_PASSWORD;
  } else if (params.get('profile') === 'email-changed') {
    params.delete('profile');
    params.set('email', 'changed');
    target = PROFILE_PATH;
  }
  if (!target) return null;
  const query = params.toString();
  return query ? `${target}?${query}` : target;
}

/** Where to go back to after an account screen or Profile (passed in navigation state). */
export interface ReturnState {
  from?: string;
}
