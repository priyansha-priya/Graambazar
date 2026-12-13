/**
 * Every query key in one place. Per-user data starts with the user's id, so another account
 * never sees the previous account's cache (AuthContext also clears the cache when the user changes).
 */
export const queryKeys = {
  customerOrders: (uid: string) => ['me', uid, 'orders'] as const,
  /** Stores this user manages (owned stores, or every store for an admin). */
  myStores: (uid: string) => ['me', uid, 'stores'] as const,
  /** Safety profiles this user may see (full for partners and admins, else the public list). */
  safetyProfiles: (uid: string) => ['me', uid, 'safety-profiles'] as const,
  safetyAssessment: (uid: string, storeId: string) => ['me', uid, 'safety-assessment', storeId] as const,
  sellerOrders: (storeId: string) => ['seller', storeId, 'orders'] as const,
  storeProducts: (storeId: string, withListings: boolean) => ['seller', storeId, 'products', withListings] as const,
  /** Tazgo catalog items matching what the partner types in Add product. */
  catalogSuggest: (storeId: string, vertical: string, q: string) => ['seller', storeId, 'catalog-suggest', vertical, q] as const,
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
  /** Dashboard counts and totals (`GET /api/admin/summary`). */
  adminSummary: ['admin', 'summary'] as const,
  /** Catalog items a product under review could link to. */
  adminCatalogMatches: (productId: string) => ['admin', 'catalog-matches', productId] as const,
  /** Approved products several stores sell under one name (grouping tool). */
  adminCatalogGroups: ['admin', 'catalog-groups'] as const,
  /** Public catalog masters (read by admin and partner screens). */
  catalogMasters: ['catalog', 'masters'] as const,
  catalogCategories: ['catalog', 'categories'] as const,
  storefrontContent: ['catalog', 'storefront-content'] as const,
  /** `GET /api/legal/info`: business and grievance details on the legal pages. */
  legalInfo: ['legal', 'info'] as const,
  publicSafetyProfiles: ['catalog', 'safety-profiles'] as const,
  /** `GET /api/push/config`: whether the server can send push notifications. */
  pushConfig: ['push', 'config'] as const,
  /** Home sections for a location (`GET /api/catalog/verticals`). */
  verticals: (locationParams: string) => ['catalog', 'verticals', locationParams] as const,
  /** One search across every section for a location (`GET /api/search`). */
  search: (locationParams: string, q: string) => ['catalog', 'search', locationParams, q] as const,
};
