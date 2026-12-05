import { adminPath, parseRoute, portalOf, sellerPath, type ParsedRoute, type UserPortalRole } from './routes';

/**
 * Which area of the app an account may use. The server guards the data; this decides what each
 * account is shown and where it lands:
 * - SUPER_ADMIN: every area (and the Customer / Partner / Admin View switch);
 * - ADMIN (operations, finance, support): the admin area only, its menus filtered by permission;
 * - PARTNER (an account with a store): the partner area only;
 * - CUSTOMER and GUEST: the shopping area only.
 * LOADING: the role or the stores are not known yet.
 */
export type AccountKind = 'LOADING' | 'GUEST' | 'CUSTOMER' | 'PARTNER' | 'ADMIN' | 'SUPER_ADMIN';

/** sessionStorage key: the page to land from after a Google sign-in (it comes back with a page load). */
export const LANDING_KEY = 'tazgo_landing';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN_OPS', 'ADMIN_FINANCE', 'ADMIN_SUPPORT'];

export function accountKindOf(input: {
  authLoading: boolean;
  signedIn: boolean;
  role: string | null | undefined;
  storesLoading: boolean;
  storeCount: number;
}): AccountKind {
  if (input.authLoading) return 'LOADING';
  if (!input.signedIn) return 'GUEST';
  if (input.role === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (input.role && ADMIN_ROLES.includes(input.role)) return 'ADMIN';
  if (input.storesLoading) return 'LOADING';
  return input.storeCount > 0 ? 'PARTNER' : 'CUSTOMER';
}

/** The area an account works in. */
export function homePortalOf(kind: AccountKind): UserPortalRole {
  if (kind === 'PARTNER') return 'SELLER';
  if (kind === 'ADMIN' || kind === 'SUPER_ADMIN') return 'ADMIN';
  return 'CUSTOMER';
}

/** Where an account lands: shopping home, partner dashboard or admin dashboard. */
export function homePathOf(kind: AccountKind): string {
  const portal = homePortalOf(kind);
  if (portal === 'SELLER') return sellerPath('DASHBOARD');
  if (portal === 'ADMIN') return adminPath('DASHBOARD');
  return '/';
}

/** May this account open this page? Account screens, Profile and Page not found are for everyone. */
export function mayOpen(kind: AccountKind, route: ParsedRoute): boolean {
  if (kind === 'LOADING' || kind === 'SUPER_ADMIN') return true;
  const shopper = kind === 'GUEST' || kind === 'CUSTOMER';
  switch (route.kind) {
    case 'customer':
    case 'becomePartner':
      return shopper;
    case 'seller':
      return kind === 'PARTNER';
    case 'admin':
      return kind === 'ADMIN';
    default:
      return true;
  }
}

/**
 * Where to go right after signing in from `from` (the page the sign-in screen was opened from):
 * back there when it is in this account's own area (or Profile), otherwise its home.
 */
export function landingPathOf(kind: AccountKind, from: string): string {
  const route = parseRoute(from.split(/[?#]/)[0] || '/');
  const ownArea =
    route.kind === 'profile' ||
    ((route.kind === 'customer' || route.kind === 'seller' || route.kind === 'admin' || route.kind === 'becomePartner') &&
      portalOf(route) === homePortalOf(kind));
  return ownArea && mayOpen(kind, route) ? from : homePathOf(kind);
}
