/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { queryKeys } from '../lib/queryKeys';
import { ApiError, apiGet, apiSend } from '../lib/api';
import { adminErrorMessage as errorText, adminOrdersQuery } from '../features/admin/queries/adminOrdersQuery';
import { adminProductsQuery } from '../features/admin/queries/adminProductsQuery';
import { adminApplicationsQuery, adminSellersQuery } from '../features/admin/queries/adminPartnersQuery';
import { adminCustomersQuery } from '../features/admin/queries/adminCustomersQuery';
import { adminFinanceQuery } from '../features/admin/queries/adminFinanceQuery';
import { catalogCategoriesQuery, catalogMastersQuery } from '../features/admin/queries/catalogMastersQuery';
import { engagementQuery } from '../features/admin/queries/engagementQuery';
import { adminAuditLogsQuery, adminCoverageQuery, adminFleetQuery } from '../features/admin/queries/adminOpsQuery';
import type { AdminModuleKey, AdminRole, AdminUser, RolePermissionMatrix } from '../types/admin';

/**
 * The admin portal's identity, permissions and shared status. Every admin list lives in a query
 * hook under src/features/admin/queries (useAdminOrders, useAdminProducts, useAdminSellers, …);
 * this context keeps who the admin is, what the screens may show, the badge counts, the first-load
 * skeleton and the error banner.
 */
interface AdminContextType {
  // Admin users and roles (GET /api/admin/rbac/summary)
  adminUsers: AdminUser[];
  currentAdmin: AdminUser;
  /** POST /api/admin/rbac/users: the account must already exist (linked by email). */
  addAdminUser: (user: AdminUserInput) => Promise<boolean>;
  /** PATCH /api/admin/rbac/users/:id: email and phone belong to the linked account and cannot change here. */
  updateAdminUser: (
    adminId: string,
    patch: Partial<Pick<AdminUser, 'name' | 'role' | 'status' | 'assignedAreas'>>
  ) => Promise<boolean>;
  rolePermissions: RolePermissionMatrix;
  updateRolePermission: (
    role: AdminRole,
    module: AdminModuleKey,
    key: 'view' | 'manage' | 'approve' | 'export',
    value: boolean
  ) => void;
  hasPermission: (
    module: AdminModuleKey,
    action?: 'view' | 'manage' | 'approve' | 'export'
  ) => boolean;

  // Badge counts for the sidebar, header and menus.
  /** Registrations waiting for the team (draft or in review). */
  pendingApplicationsCount: number;
  /** Products waiting for review. */
  pendingProductsCount: number;
  /** Payouts not settled yet. */
  pendingPayoutsCount: number;
  /** Open or investigating support cases. */
  openSupportCasesCount: number;
  /** Reviews flagged for moderation. */
  flaggedReviewsCount: number;

  /** Removes leftover demo data from localStorage and reloads every admin list. */
  resetAdminData: () => void;
  /** Reloads every admin list from the server (used by retry buttons). */
  refreshAdminData: () => Promise<void>;
  lastApiError: string | null;
  /** Shows a message in the admin error banner (null clears it); used by the admin query hooks. */
  reportApiError: (message: string | null) => void;
  /** True until the admin lists have loaded once: screens show shimmer loaders. */
  isInitialLoading: boolean;
  clearApiError: () => void;
}

const ALL_MODULES: AdminModuleKey[] = [
  'DASHBOARD',
  'ANALYTICS',
  'VERTICALS',
  'MASTER_CATEGORIES',
  'MASTER_BRANDS',
  'MASTER_UNITS',
  'MASTER_ATTRIBUTES',
  'MASTER_VARIANTS',
  'MASTER_ADDONS',
  'MASTER_AVAILABILITY',
  'PRODUCTS',
  'APPLICATIONS',
  'SELLERS',
  'SAFETY_QUALITY',
  'CUSTOMERS',
  'SELLER_COVERAGE',
  'ORDERS',
  'DELIVERY_FLEET',
  'OFFERS',
  'CMS_BANNERS',
  'BROADCASTS',
  'REVIEWS',
  'FEE_RULES',
  'PAYOUTS',
  'POLICIES_TAX',
  'UDHARI',
  'SUPPORT',
  'ROLES',
  'SETTINGS',
  'AUDIT_LOGS',
];

const createFullPermissions = (): Record<AdminModuleKey, { view: boolean; manage: boolean; approve: boolean; export: boolean }> => {
  const map = {} as Record<AdminModuleKey, { view: boolean; manage: boolean; approve: boolean; export: boolean }>;
  ALL_MODULES.forEach((m) => {
    map[m] = { view: true, manage: true, approve: true, export: true };
  });
  return map;
};

const INITIAL_ROLE_PERMISSIONS: RolePermissionMatrix = {
  SUPER_ADMIN: createFullPermissions(),
  ADMIN_OPS: {
    DASHBOARD: { view: true, manage: false, approve: false, export: true },
    ANALYTICS: { view: true, manage: false, approve: false, export: true },
    VERTICALS: { view: true, manage: true, approve: false, export: false },
    MASTER_CATEGORIES: { view: true, manage: true, approve: false, export: true },
    MASTER_BRANDS: { view: true, manage: true, approve: true, export: true },
    MASTER_UNITS: { view: true, manage: true, approve: false, export: true },
    MASTER_ATTRIBUTES: { view: true, manage: true, approve: false, export: true },
    MASTER_VARIANTS: { view: true, manage: true, approve: false, export: true },
    MASTER_ADDONS: { view: true, manage: true, approve: false, export: true },
    MASTER_AVAILABILITY: { view: true, manage: true, approve: false, export: true },
    PRODUCTS: { view: true, manage: true, approve: true, export: true },
    APPLICATIONS: { view: true, manage: true, approve: true, export: true },
    SELLERS: { view: true, manage: true, approve: true, export: true },
    SAFETY_QUALITY: { view: true, manage: true, approve: true, export: true },
    CUSTOMERS: { view: true, manage: true, approve: false, export: true },
    SELLER_COVERAGE: { view: true, manage: true, approve: false, export: true },
    ORDERS: { view: true, manage: true, approve: false, export: true },
    DELIVERY_FLEET: { view: true, manage: true, approve: true, export: true },
    OFFERS: { view: true, manage: true, approve: false, export: false },
    CMS_BANNERS: { view: true, manage: true, approve: false, export: false },
    BROADCASTS: { view: true, manage: true, approve: false, export: false },
    REVIEWS: { view: true, manage: true, approve: true, export: false },
    FEE_RULES: { view: true, manage: false, approve: false, export: false },
    PAYOUTS: { view: true, manage: false, approve: false, export: false },
    POLICIES_TAX: { view: true, manage: true, approve: false, export: false },
    UDHARI: { view: true, manage: false, approve: false, export: false },
    SUPPORT: { view: true, manage: true, approve: false, export: false },
    ROLES: { view: false, manage: false, approve: false, export: false },
    SETTINGS: { view: true, manage: false, approve: false, export: false },
    AUDIT_LOGS: { view: true, manage: false, approve: false, export: true },
  },
  ADMIN_FINANCE: {
    DASHBOARD: { view: true, manage: false, approve: false, export: true },
    ANALYTICS: { view: true, manage: false, approve: false, export: true },
    VERTICALS: { view: true, manage: false, approve: false, export: false },
    MASTER_CATEGORIES: { view: true, manage: false, approve: false, export: false },
    MASTER_BRANDS: { view: true, manage: false, approve: false, export: false },
    MASTER_UNITS: { view: false, manage: false, approve: false, export: false },
    MASTER_ATTRIBUTES: { view: false, manage: false, approve: false, export: false },
    MASTER_VARIANTS: { view: true, manage: false, approve: false, export: true },
    MASTER_ADDONS: { view: false, manage: false, approve: false, export: false },
    MASTER_AVAILABILITY: { view: false, manage: false, approve: false, export: false },
    PRODUCTS: { view: true, manage: false, approve: false, export: true },
    APPLICATIONS: { view: true, manage: false, approve: false, export: false },
    SELLERS: { view: true, manage: false, approve: false, export: true },
    SAFETY_QUALITY: { view: true, manage: false, approve: false, export: false },
    CUSTOMERS: { view: true, manage: false, approve: false, export: true },
    SELLER_COVERAGE: { view: true, manage: true, approve: false, export: true },
    ORDERS: { view: true, manage: false, approve: false, export: true },
    DELIVERY_FLEET: { view: false, manage: false, approve: false, export: false },
    OFFERS: { view: true, manage: true, approve: true, export: true },
    CMS_BANNERS: { view: false, manage: false, approve: false, export: false },
    BROADCASTS: { view: false, manage: false, approve: false, export: false },
    REVIEWS: { view: false, manage: false, approve: false, export: false },
    FEE_RULES: { view: true, manage: true, approve: true, export: true },
    PAYOUTS: { view: true, manage: true, approve: true, export: true },
    POLICIES_TAX: { view: true, manage: true, approve: true, export: true },
    UDHARI: { view: true, manage: false, approve: false, export: true },
    SUPPORT: { view: true, manage: true, approve: true, export: true },
    ROLES: { view: false, manage: false, approve: false, export: false },
    SETTINGS: { view: false, manage: false, approve: false, export: false },
    AUDIT_LOGS: { view: true, manage: false, approve: false, export: true },
  },
  ADMIN_SUPPORT: {
    DASHBOARD: { view: true, manage: false, approve: false, export: false },
    ANALYTICS: { view: true, manage: false, approve: false, export: false },
    VERTICALS: { view: false, manage: false, approve: false, export: false },
    MASTER_CATEGORIES: { view: true, manage: false, approve: false, export: false },
    MASTER_BRANDS: { view: false, manage: false, approve: false, export: false },
    MASTER_UNITS: { view: false, manage: false, approve: false, export: false },
    MASTER_ATTRIBUTES: { view: false, manage: false, approve: false, export: false },
    MASTER_VARIANTS: { view: false, manage: false, approve: false, export: false },
    MASTER_ADDONS: { view: false, manage: false, approve: false, export: false },
    MASTER_AVAILABILITY: { view: true, manage: false, approve: false, export: false },
    PRODUCTS: { view: true, manage: false, approve: false, export: false },
    APPLICATIONS: { view: true, manage: false, approve: false, export: false },
    SELLERS: { view: true, manage: false, approve: false, export: false },
    SAFETY_QUALITY: { view: true, manage: false, approve: false, export: false },
    CUSTOMERS: { view: true, manage: true, approve: false, export: false },
    SELLER_COVERAGE: { view: true, manage: false, approve: false, export: false },
    ORDERS: { view: true, manage: true, approve: false, export: false },
    DELIVERY_FLEET: { view: true, manage: false, approve: false, export: false },
    OFFERS: { view: true, manage: false, approve: false, export: false },
    CMS_BANNERS: { view: false, manage: false, approve: false, export: false },
    BROADCASTS: { view: true, manage: true, approve: false, export: false },
    REVIEWS: { view: true, manage: true, approve: true, export: false },
    FEE_RULES: { view: false, manage: false, approve: false, export: false },
    PAYOUTS: { view: false, manage: false, approve: false, export: false },
    POLICIES_TAX: { view: true, manage: false, approve: false, export: false },
    UDHARI: { view: true, manage: false, approve: false, export: false },
    SUPPORT: { view: true, manage: true, approve: true, export: true },
    ROLES: { view: false, manage: false, approve: false, export: false },
    SETTINGS: { view: false, manage: false, approve: false, export: false },
    AUDIT_LOGS: { view: true, manage: false, approve: false, export: false },
  },
};

export const ADMIN_ROLES: AdminRole[] = ['SUPER_ADMIN', 'ADMIN_OPS', 'ADMIN_FINANCE', 'ADMIN_SUPPORT'];

/** Shown when nobody (or a non-admin) is signed in: every permission check fails. */
const NO_ADMIN: AdminUser = { id: '', name: 'Not signed in', email: '', phone: '', role: 'ADMIN_SUPPORT', status: 'SUSPENDED' };

export type AdminUserInput = Pick<AdminUser, 'name' | 'email' | 'phone' | 'role' | 'status' | 'assignedAreas'>;

/** localStorage keys from the old demo mode; "Reset" removes any that are left. */
const STORAGE_KEYS = {
  ADMIN_USERS: 'grambazaar_admin_users_v2',
  ROLE_PERMISSIONS: 'grambazaar_role_permissions_v3',
  AUDIT_LOGS: 'grambazaar_admin_audit_logs_v2',
  APPLICATIONS: 'grambazaar_admin_applications_v2',
  SELLERS: 'grambazaar_admin_sellers_v2',
  VERTICALS: 'grambazaar_admin_verticals_v2',
  CATEGORIES: 'grambazaar_admin_categories_v2',
  ATTRIBUTES: 'grambazaar_admin_attributes_v2',
  UNITS: 'grambazaar_admin_units_v2',
  OPTION_GROUPS: 'grambazaar_admin_option_groups_v2',
  BRANDS: 'grambazaar_admin_brands_v2',
  VARIANT_MASTERS: 'grambazaar_admin_variant_masters_v1',
  AVAILABILITY_CONFIGS: 'grambazaar_admin_availability_configs_v1',
  PRODUCTS: 'grambazaar_admin_products_v2',
  FEE_RULES: 'grambazaar_admin_fee_rules_v2',
  OFFERS: 'grambazaar_admin_offers_v2',
  SUPPORT_CASES: 'grambazaar_admin_support_v2',
  SETTINGS: 'grambazaar_admin_settings_v2',
  CUSTOMERS: 'grambazaar_admin_customers_v1',
  PAYOUTS: 'grambazaar_admin_payouts_v1',
  TRANSACTIONS: 'grambazaar_admin_transactions_v1',
  REFUNDS: 'grambazaar_admin_refunds_v1',
  CMS_BANNERS: 'grambazaar_admin_cms_banners_v1',
  FEATURED_SELLERS: 'grambazaar_admin_featured_sellers_v1',
  CMS_POLICIES: 'grambazaar_admin_cms_policies_v1',
  REVIEWS: 'grambazaar_admin_reviews_v1',
  BROADCASTS: 'grambazaar_admin_broadcasts_v1',
  TAX_SLABS: 'grambazaar_admin_tax_slabs_v1',
  CANCELLATION_RULES: 'grambazaar_admin_cancellation_rules_v1',
  DELIVERY_PARTNERS: 'grambazaar_admin_delivery_partners_v1',
};

type RbacSummary = { adminUsers: AdminUser[]; rolePermissions: RolePermissionMatrix };

/** Admin users and the role permission matrix (`GET /api/admin/rbac/summary`). */
const adminRbacQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminRbac,
    queryFn: () =>
      apiGet<Partial<RbacSummary>>('/api/admin/rbac/summary', 'Unable to load admin roles.').then(
        (d): RbacSummary => ({ adminUsers: d.adminUsers ?? [], rolePermissions: d.rolePermissions ?? INITIAL_ROLE_PERMISSIONS })
      ),
    enabled,
  });

const AdminContext = createContext<AdminContextType | null>(null);
const SAVE_FAILED = 'Changes save nahi ho paaye. Please try again.';

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { dbProfile } = useAuth();
  const queryClient = useQueryClient();
  const [lastApiError, setLastApiError] = useState<string | null>(null);
  const clearApiError = useCallback(() => setLastApiError(null), []);

  // Only active admins call /api/admin/*: anyone else would just get 401/403. The server still
  // checks every call.
  const signedInAsAdmin = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);

  const rbac = useQuery(adminRbacQuery(signedInAsAdmin));
  const adminUsers = useMemo(() => (signedInAsAdmin ? (rbac.data?.adminUsers ?? []) : []), [signedInAsAdmin, rbac.data]);
  const rolePermissions = rbac.data?.rolePermissions ?? INITIAL_ROLE_PERMISSIONS;

  // The signed-in user's admin profile. The server enforces every permission; this only decides
  // which buttons the screens show.
  const currentAdmin = useMemo<AdminUser>(() => {
    if (!dbProfile) return NO_ADMIN;
    const listed = adminUsers.find((u) => u.id === dbProfile.id);
    if (listed) return listed;
    if (ADMIN_ROLES.includes(dbProfile.role as AdminRole)) {
      return {
        id: dbProfile.id,
        name: dbProfile.displayName,
        email: dbProfile.email ?? '',
        phone: dbProfile.phone,
        role: dbProfile.role as AdminRole,
        status: 'ACTIVE',
      };
    }
    return NO_ADMIN;
  }, [dbProfile, adminUsers]);

  const hasPermission = (module: AdminModuleKey, action: 'view' | 'manage' | 'approve' | 'export' = 'view'): boolean => {
    if (!currentAdmin.id || currentAdmin.status === 'SUSPENDED') return false;
    if (currentAdmin.role === 'SUPER_ADMIN') return true;
    const roleMap = rolePermissions[currentAdmin.role];
    const entry = roleMap?.[module] ?? INITIAL_ROLE_PERMISSIONS[currentAdmin.role]?.[module];
    if (!entry) return false;
    return Boolean(entry[action]);
  };

  const setRbac = (fn: (d: RbacSummary) => RbacSummary) =>
    queryClient.setQueryData<RbacSummary>(queryKeys.adminRbac, (d) => (d ? fn(d) : d));
  /** After a saved rbac write: apply it, or reload when nothing is cached; the audit log has a new row. */
  const savedRbac = (fn: (d: RbacSummary) => RbacSummary) => {
    if (queryClient.getQueryData(queryKeys.adminRbac) === undefined) void queryClient.invalidateQueries({ queryKey: queryKeys.adminRbac });
    else setRbac(fn);
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminAuditLogs });
  };

  /** A Super Admin write to the admin users; the server's record goes into the list. */
  const saveAdminUser = async (url: string, method: 'POST' | 'PATCH', body: unknown, apply: (users: AdminUser[], saved: AdminUser) => AdminUser[]) => {
    try {
      const { adminUser } = await apiSend<{ adminUser?: AdminUser }>(url, method, body, SAVE_FAILED);
      if (!adminUser) throw new ApiError(SAVE_FAILED, 500);
      await queryClient.cancelQueries({ queryKey: queryKeys.adminRbac });
      savedRbac((d) => ({ ...d, adminUsers: apply(d.adminUsers, adminUser) }));
      setLastApiError(null);
      return true;
    } catch (error) {
      setLastApiError(errorText(error));
      return false;
    }
  };
  const addAdminUser = (user: AdminUserInput) =>
    saveAdminUser('/api/admin/rbac/users', 'POST', { ...user, assignedAreas: user.assignedAreas ?? 'ALL' }, (users, created) => [
      created,
      ...users.filter((u) => u.id !== created.id),
    ]);
  const updateAdminUser = (adminId: string, patch: Partial<Pick<AdminUser, 'name' | 'role' | 'status' | 'assignedAreas'>>) =>
    saveAdminUser(`/api/admin/rbac/users/${encodeURIComponent(adminId)}`, 'PATCH', patch, (users, updated) =>
      users.map((u) => (u.id === adminId ? updated : u))
    );

  // Permission toggles still waiting for the server: only the last reply replaces the whole matrix,
  // so a quick second toggle does not flip back while the first one's reply arrives.
  const pendingToggles = useRef(0);
  /** Shows the change at once; the server's matrix replaces it, or only this cell goes back. The server audits it. */
  const updateRolePermission = (role: AdminRole, module: AdminModuleKey, key: 'view' | 'manage' | 'approve' | 'export', value: boolean) => {
    if (role === 'SUPER_ADMIN') return; // Super Admin always keeps full access
    const setCell = (v: boolean) =>
      setRbac((d) => ({
        ...d,
        rolePermissions: { ...d.rolePermissions, [role]: { ...d.rolePermissions[role], [module]: { ...d.rolePermissions[role][module], [key]: v } } },
      }));
    pendingToggles.current += 1;
    void (async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.adminRbac });
      const before = queryClient.getQueryData<RbacSummary>(queryKeys.adminRbac)?.rolePermissions[role]?.[module]?.[key];
      setCell(value);
      try {
        const reply = await apiSend<{ rolePermissions?: RolePermissionMatrix }>('/api/admin/rbac/permissions', 'PATCH', { role, module, key, value }, SAVE_FAILED);
        if (!reply.rolePermissions) throw new ApiError(SAVE_FAILED, 500);
        pendingToggles.current -= 1;
        if (pendingToggles.current === 0) savedRbac((d) => ({ ...d, rolePermissions: reply.rolePermissions! }));
        setLastApiError(null);
      } catch (error) {
        pendingToggles.current -= 1;
        setLastApiError(errorText(error));
        if (before !== undefined) setCell(before);
        if (pendingToggles.current === 0) void queryClient.invalidateQueries({ queryKey: queryKeys.adminRbac });
      }
    })();
  };

  // Status-only observers of the admin lists (they re-render only when loading, an error or a
  // badge count changes): the first-load skeleton waits for them, and a list that could not be
  // loaded at all shows the banner. A failed background refresh keeps the list on screen quietly;
  // 401 / 403 are covered by the sign-in banner.
  const watch = { select: () => true, notifyOnChangeProps: ['isPending', 'error', 'data'] as ('isPending' | 'error' | 'data')[] };
  const ordersStatus = useQuery({ ...adminOrdersQuery(signedInAsAdmin), ...watch });
  const productsStatus = useQuery({
    ...adminProductsQuery(signedInAsAdmin),
    ...watch,
    select: (list) => list.filter((p) => p.moderationStatus === 'PENDING_REVIEW').length,
  });
  const sellersStatus = useQuery({ ...adminSellersQuery(signedInAsAdmin), ...watch });
  const applicationsStatus = useQuery({
    ...adminApplicationsQuery(signedInAsAdmin),
    ...watch,
    select: (list) => list.filter((a) => a.status === 'PENDING_REVIEW' || a.status === 'DRAFT').length,
  });
  const customersStatus = useQuery({ ...adminCustomersQuery(signedInAsAdmin), ...watch });
  const financeStatus = useQuery({
    ...adminFinanceQuery(signedInAsAdmin),
    ...watch,
    select: (finance) => finance.payouts.filter((p) => p.status !== 'SETTLED').length,
  });
  // The public catalog masters: admin screens (product forms, filters) need them on first load too.
  const mastersStatus = useQuery({ ...catalogMastersQuery(), ...watch });
  const categoriesStatus = useQuery({ ...catalogCategoriesQuery(), ...watch });
  const engagementStatus = useQuery({
    ...engagementQuery(true),
    enabled: signedInAsAdmin,
    ...watch,
    select: (e) => ({
      openSupport: e.supportCases.filter((c) => c.status === 'OPEN' || c.status === 'INVESTIGATING').length,
      flaggedReviews: e.reviews.filter((r) => r.status === 'FLAGGED').length,
    }),
  });
  const coverageStatus = useQuery({ ...adminCoverageQuery(signedInAsAdmin), ...watch });
  const fleetStatus = useQuery({ ...adminFleetQuery(signedInAsAdmin), ...watch });
  const auditStatus = useQuery({ ...adminAuditLogsQuery(signedInAsAdmin), ...watch });

  const count = (n: number | undefined) => (signedInAsAdmin ? (n ?? 0) : 0);
  const pendingProductsCount = count(productsStatus.data);
  const pendingApplicationsCount = count(applicationsStatus.data);
  const pendingPayoutsCount = count(financeStatus.data);
  const openSupportCasesCount = count(engagementStatus.data?.openSupport);
  const flaggedReviewsCount = count(engagementStatus.data?.flaggedReviews);

  const listStatuses = [
    rbac,
    ordersStatus,
    productsStatus,
    sellersStatus,
    applicationsStatus,
    customersStatus,
    financeStatus,
    mastersStatus,
    categoriesStatus,
    engagementStatus,
    coverageStatus,
    fleetStatus,
    auditStatus,
  ];
  const listLoadError = signedInAsAdmin ? (listStatuses.find((q) => q.data === undefined && q.error)?.error ?? null) : null;
  useEffect(() => {
    if (!listLoadError) return;
    if (!(listLoadError instanceof ApiError)) setLastApiError('Could not reach the server. Please try again.');
    else if (listLoadError.status !== 401 && listLoadError.status !== 403) {
      setLastApiError('Some admin data could not be loaded. Please try again.');
    }
  }, [listLoadError]);
  const isInitialLoading = signedInAsAdmin && listStatuses.some((q) => q.isPending);

  const refreshAdminData = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      // Signed-in safety profiles live under ['me', uid, 'safety-profiles'].
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'me' && q.queryKey[2] === 'safety-profiles' }),
    ]);
  }, [queryClient]);

  const resetAdminData = () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // Storage unavailable: nothing to remove.
      }
    });
    void refreshAdminData();
  };

  return (
    <AdminContext.Provider
      value={{
        adminUsers,
        currentAdmin,
        addAdminUser,
        updateAdminUser,
        rolePermissions,
        updateRolePermission,
        hasPermission,
        pendingApplicationsCount,
        pendingProductsCount,
        pendingPayoutsCount,
        openSupportCasesCount,
        flaggedReviewsCount,
        resetAdminData,
        refreshAdminData,
        lastApiError,
        reportApiError: setLastApiError,
        isInitialLoading,
        clearApiError,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
