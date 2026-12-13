/**
 * The app's URLs: every portal screen, customer screen, account screen and Profile has a path.
 * `parseRoute` turns a pathname into the screen to show; the `*Path` helpers build paths.
 * Home tabs, shop menus and the quick store's category / search / item pages have paths too:
 *   /t/:vertical, /t/:vertical/shop/:shop, /t/:vertical/c/:category, /t/:vertical/search?q=…,
 *   and ?item=:id on any quick page for the item sheet. Cart and checkout: /cart/:vertical, /checkout/:vertical.
 */
import type { SellerViewType } from '../components/layout/SellerSidebar';
import type { AdminModuleKey } from '../types/admin';
import type { AuthScreenType } from '../features/auth/types';

export type UserPortalRole = 'CUSTOMER' | 'SELLER' | 'ADMIN';
export type CustomerView = 'MARKETPLACE' | 'SEARCH' | 'CART' | 'CHECKOUT' | 'ORDER_TRACKING' | 'ORDER_HISTORY' | 'MY_UDHAR';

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
  MASTER_AVAILABILITY: 'masters/availability',
  PRODUCTS: 'products',
  APPLICATIONS: 'applications',
  SELLERS: 'partners',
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
  /** One search across every section (`?q=`). */
  SEARCH: '/search',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ORDER_HISTORY: '/orders',
  MY_UDHAR: '/udhar',
};

/** The quick-commerce section's vertical id. */
export const QUICK_VERTICAL_ID = 'QUICK';

export const PROFILE_PATH = '/profile';
/** Partner self-registration (a customer-side page, outside the partner portal). */
export const BECOME_PARTNER_PATH = '/become-a-partner';
export const PRIVACY_POLICY_PATH = '/privacy-policy';
export const TERMS_PATH = '/terms-and-conditions';

const join = (base: string, segment: string) => (segment ? `${base}/${segment}` : base);

/** The partner (seller) portal. Users see "Partner"; code and API keep the name "seller". */
export const PARTNER_BASE = '/partner';
/** The portal's old address; its links redirect to the same page under /partner. */
const LEGACY_SELLER_BASE = '/seller';

export const sellerPath = (view: SellerViewType) => join(PARTNER_BASE, SELLER_SEGMENTS[view]);

const underBase = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Admin pages that were renamed: old segment → new segment. */
const LEGACY_ADMIN_SEGMENTS = new Map<string, string>([['sellers', 'partners']]);

/**
 * Old "seller" addresses → the same page at its new address (null for any other path):
 * `/seller/…` → `/partner/…`, `/admin/sellers` → `/admin/partners`.
 */
export function legacySellerRedirect(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (underBase(path, LEGACY_SELLER_BASE)) return `${PARTNER_BASE}${path.slice(LEGACY_SELLER_BASE.length)}`;
  const admin = /^\/admin\/([^/]+)$/.exec(path);
  const moved = admin && LEGACY_ADMIN_SEGMENTS.get(admin[1]);
  return moved ? `/admin/${moved}` : null;
}
export const adminPath = (view: AdminModuleKey) => join('/admin', ADMIN_SEGMENTS[view]);
export const authPath = (screen: AuthScreenType) => AUTH_PATHS[screen];
export const orderTrackingPath = (orderNumber: string) => `/orders/${encodeURIComponent(orderNumber)}`;
export const customerPath = (view: Exclude<CustomerView, 'ORDER_TRACKING'>) => CUSTOMER_PATHS[view];

/** Vertical ids are upper case (QUICK, FOOD, HOME_SERVICES); paths use `quick`, `food`, `home-services`. */
export const verticalSlug = (verticalId: string) => verticalId.toLowerCase().replace(/_/g, '-');
const verticalFromSlug = (slug: string) => decodeURIComponent(slug).toUpperCase().replace(/-/g, '_');
const tab = (verticalId: string) => `/t/${encodeURIComponent(verticalSlug(verticalId))}`;

export const homePath = (verticalId: string | null) => (verticalId ? tab(verticalId) : '/');
export const shopPath = (verticalId: string, shopSlug: string) => `${tab(verticalId)}/shop/${encodeURIComponent(shopSlug)}`;
export const quickCategoryPath = (verticalId: string, category: string) => `${tab(verticalId)}/c/${encodeURIComponent(category)}`;
export const quickSearchPath = (verticalId: string, query: string) =>
  `${tab(verticalId)}/search?${new URLSearchParams({ q: query }).toString()}`;
export const cartPath = (verticalId: string | null) => (verticalId ? `/cart/${encodeURIComponent(verticalSlug(verticalId))}` : '/cart');
export const checkoutPath = (verticalId: string | null) =>
  verticalId ? `/checkout/${encodeURIComponent(verticalSlug(verticalId))}` : '/checkout';

/** The quick store's item sheet is `?item=:id` on top of whichever quick page opened it. */
export function withItem(pathname: string, search: string, itemId: string | null): string {
  const params = new URLSearchParams(search);
  if (itemId) params.set('item', itemId);
  else params.delete('item');
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** The page inside a home tab. */
export type HomePage =
  | { kind: 'tab' }
  | { kind: 'shop'; shop: string }
  | { kind: 'category'; category: string }
  | { kind: 'search' };

export type ParsedRoute =
  | {
      kind: 'customer';
      view: CustomerView;
      orderNumber: string | null;
      /** The vertical named in the path (home tab, cart, checkout); null for `/`, `/cart`, … */
      vertical: string | null;
      home: HomePage;
    }
  | { kind: 'seller'; view: SellerViewType }
  | { kind: 'admin'; view: AdminModuleKey }
  | { kind: 'auth'; screen: AuthScreenType }
  | { kind: 'profile' }
  | { kind: 'becomePartner' }
  /** Privacy Policy and Terms & Conditions: public, for every account. */
  | { kind: 'legal'; page: 'privacy' | 'terms' }
  | { kind: 'notFound'; portal: UserPortalRole };

const findKey = <K extends string>(segments: Record<K, string>, segment: string): K | undefined =>
  (Object.keys(segments) as K[]).find((key) => segments[key] === segment);

const TAB: HomePage = { kind: 'tab' };

/** The screen for a pathname (trailing slashes ignored). Unknown paths are `notFound`. */
export function parseRoute(pathname: string): ParsedRoute {
  const path = pathname.replace(/\/+$/, '') || '/';

  // Old /seller links show the same screen until App rewrites the address to /partner.
  const portalBase = underBase(path, PARTNER_BASE) ? PARTNER_BASE : underBase(path, LEGACY_SELLER_BASE) ? LEGACY_SELLER_BASE : null;
  if (portalBase) {
    const view = findKey(SELLER_SEGMENTS, path.slice(portalBase.length).replace(/^\//, ''));
    return view ? { kind: 'seller', view } : { kind: 'notFound', portal: 'SELLER' };
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    const segment = path.slice('/admin'.length).replace(/^\//, '');
    // Renamed pages show the same screen until App rewrites the address.
    const view = findKey(ADMIN_SEGMENTS, LEGACY_ADMIN_SEGMENTS.get(segment) ?? segment);
    return view ? { kind: 'admin', view } : { kind: 'notFound', portal: 'ADMIN' };
  }

  const auth = findKey(AUTH_PATHS, path);
  if (auth) return { kind: 'auth', screen: auth };
  if (path === PROFILE_PATH) return { kind: 'profile' };
  if (path === BECOME_PARTNER_PATH) return { kind: 'becomePartner' };
  if (path === PRIVACY_POLICY_PATH) return { kind: 'legal', page: 'privacy' };
  if (path === TERMS_PATH) return { kind: 'legal', page: 'terms' };

  const customer = findKey(CUSTOMER_PATHS, path);
  if (customer) return { kind: 'customer', view: customer, orderNumber: null, vertical: null, home: TAB };
  const tracking = /^\/orders\/([^/]+)$/.exec(path);
  if (tracking) {
    return { kind: 'customer', view: 'ORDER_TRACKING', orderNumber: decodeURIComponent(tracking[1]), vertical: null, home: TAB };
  }
  const basket = /^\/(cart|checkout)\/([^/]+)$/.exec(path);
  if (basket) {
    return { kind: 'customer', view: basket[1] === 'cart' ? 'CART' : 'CHECKOUT', orderNumber: null, vertical: verticalFromSlug(basket[2]), home: TAB };
  }
  const home = /^\/t\/([^/]+)(?:\/(shop|c)\/([^/]+)|\/(search))?$/.exec(path);
  if (home) {
    const [, slug, kind, value, search] = home;
    const page: HomePage = search
      ? { kind: 'search' }
      : kind === 'shop'
        ? { kind: 'shop', shop: decodeURIComponent(value) }
        : kind === 'c'
          ? { kind: 'category', category: decodeURIComponent(value) }
          : TAB;
    return { kind: 'customer', view: 'MARKETPLACE', orderNumber: null, vertical: verticalFromSlug(slug), home: page };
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
