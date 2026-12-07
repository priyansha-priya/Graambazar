/**
 * Every query key in one place. Per-user data starts with the user's id, so another account
 * never sees the previous account's cache (AuthContext also clears the cache when the user changes).
 */
export const queryKeys = {
  customerOrders: (uid: string) => ['me', uid, 'orders'] as const,
  /** Stores this user manages (owned stores, or every store for an admin). */
  myStores: (uid: string) => ['me', uid, 'stores'] as const,
  sellerOrders: (storeId: string) => ['seller', storeId, 'orders'] as const,
  storeProducts: (storeId: string, withListings: boolean) => ['seller', storeId, 'products', withListings] as const,
  /** Admin lists are not per user: AuthContext clears the cache when the user changes. */
  adminOrders: ['admin', 'orders'] as const,
  adminProducts: ['admin', 'products'] as const,
  adminSellers: ['admin', 'sellers'] as const,
  adminApplications: ['admin', 'applications'] as const,
  adminCustomers: ['admin', 'customers'] as const,
  adminFinance: ['admin', 'finance'] as const,
  adminEngagement: ['admin', 'engagement'] as const,
  adminCoverage: ['admin', 'coverage'] as const,
  adminFleet: ['admin', 'fleet'] as const,
  adminAuditLogs: ['admin', 'audit-logs'] as const,
  adminRbac: ['admin', 'rbac'] as const,
  /** Public catalog masters (read by admin and partner screens). */
  catalogMasters: ['catalog', 'masters'] as const,
  catalogCategories: ['catalog', 'categories'] as const,
  storefrontContent: ['catalog', 'storefront-content'] as const,
};
