import { useMemo } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type {
  AdminRole,
  AuditLogRecord,
  CoverageCheckResult,
  DeliveryPartnerInput,
  DeliveryPartnerRecord,
  SellerCoverageRecord,
  ServiceAreaRecord,
} from '../../../types/admin';
import { apiGet, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminWrite, prependTo, removeFrom, replaceIn } from './adminWrite';
import { adminErrorMessage } from './adminOrdersQuery';

const enc = encodeURIComponent;
const NO_COVERAGE: SellerCoverageRecord[] = [];
const NO_PARTNERS: DeliveryPartnerRecord[] = [];
const NO_LOGS: AuditLogRecord[] = [];

/** Shop coverage (`GET /api/admin/seller-coverage`). */
export const adminCoverageQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminCoverage,
    queryFn: () =>
      apiGet<{ sellerCoverage?: SellerCoverageRecord[] }>('/api/admin/seller-coverage', 'Unable to load shop coverage.').then((d) => d.sellerCoverage ?? []),
    enabled,
  });

/** The delivery fleet (`GET /api/admin/delivery-partners`). */
export const adminFleetQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminFleet,
    queryFn: () =>
      apiGet<{ deliveryPartners?: DeliveryPartnerRecord[] }>('/api/admin/delivery-partners', 'Unable to load the delivery fleet.').then(
        (d) => d.deliveryPartners ?? []
      ),
    enabled,
  });

/** The audit trail (`GET /api/admin/audit-logs`). */
export const adminAuditLogsQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminAuditLogs,
    queryFn: () => apiGet<{ auditLogs?: AuditLogRecord[] }>('/api/admin/audit-logs', 'Unable to load the audit log.').then((d) => d.auditLogs ?? []),
    enabled,
  });

function useIsAdmin() {
  const { dbProfile } = useAuth();
  return ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
}

/**
 * Shop coverage, the pincode areas built from it (`serviceAreas`: one entry per shop pincode for
 * the location filters; `id`, `name` and `postalCode` are the pincode), the coverage edit and the
 * pincode check. The edit is server-first and resolves true when saved.
 */
export function useAdminCoverage() {
  const enabled = useIsAdmin();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const data = useQuery(adminCoverageQuery(enabled)).data;
  const sellerCoverage = enabled ? (data ?? NO_COVERAGE) : NO_COVERAGE;

  const serviceAreas = useMemo<ServiceAreaRecord[]>(() => {
    const byPincode = new Map<string, ServiceAreaRecord>();
    for (const shop of sellerCoverage) {
      const area = byPincode.get(shop.pincode) ?? {
        id: shop.pincode,
        name: shop.pincode,
        postalCode: shop.pincode,
        district: '',
        state: '',
        isActive: false,
        activeSellersCount: 0,
        baseDeliveryFeePaise: 0,
        minOrderFreeDeliveryPaise: 0,
        landmarksCount: 0,
      };
      if (shop.status === 'ACTIVE') {
        area.isActive = true;
        area.activeSellersCount += 1;
      }
      byPincode.set(shop.pincode, area);
    }
    return [...byPincode.values()].sort((a, b) => a.id.localeCompare(b.id));
  }, [sellerCoverage]);

  const updateSellerCoverage = (sellerId: string, input: { deliveryRadiusKm: number | null; servicePincodes: string[] }) =>
    adminWrite<SellerCoverageRecord[], SellerCoverageRecord>({
      queryClient,
      key: queryKeys.adminCoverage,
      reportApiError,
      url: `/api/admin/sellers/${enc(sellerId)}/coverage`,
      method: 'PATCH',
      body: input,
      field: 'coverage',
      apply: replaceIn,
    });

  /** The shops that deliver to a pincode (+ optional coordinates); null when the check failed. */
  const checkPincodeCoverage = async (pincode: string, point?: { latitude: number; longitude: number }): Promise<CoverageCheckResult | null> => {
    try {
      const result = await apiSend<CoverageCheckResult>('/api/admin/coverage/check', 'POST', { pincode, ...(point ?? {}) }, 'Coverage check nahi ho paaya. Please try again.');
      reportApiError(null);
      return result;
    } catch (error) {
      reportApiError(adminErrorMessage(error));
      return null;
    }
  };

  return { sellerCoverage, serviceAreas, updateSellerCoverage, checkPincodeCoverage };
}

/** The delivery fleet and its writes (server-first; each resolves true when saved). */
export function useAdminFleet() {
  const enabled = useIsAdmin();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const data = useQuery(adminFleetQuery(enabled)).data;
  const deliveryPartners = enabled ? (data ?? NO_PARTNERS) : NO_PARTNERS;
  const base = { queryClient, key: queryKeys.adminFleet, reportApiError };

  const addDeliveryPartner = (partner: DeliveryPartnerInput) =>
    adminWrite<DeliveryPartnerRecord[], DeliveryPartnerRecord>({ ...base, url: '/api/admin/delivery-partners', method: 'POST', body: partner, field: 'deliveryPartner', apply: prependTo });
  const updateDeliveryPartner = (partnerId: string, patch: Partial<DeliveryPartnerInput>) =>
    adminWrite<DeliveryPartnerRecord[], DeliveryPartnerRecord>({
      ...base,
      url: `/api/admin/delivery-partners/${enc(partnerId)}`,
      method: 'PATCH',
      body: patch,
      field: 'deliveryPartner',
      apply: replaceIn,
    });
  const deleteDeliveryPartner = (partnerId: string) =>
    adminWrite<DeliveryPartnerRecord[], boolean>({
      ...base,
      url: `/api/admin/delivery-partners/${enc(partnerId)}`,
      method: 'DELETE',
      field: 'deleted',
      apply: (list) => removeFrom(list, partnerId),
    });

  return { deliveryPartners, addDeliveryPartner, updateDeliveryPartner, deleteDeliveryPartner };
}

/** The audit trail and the Super Admin purge (the server keeps one row recording the purge). */
export function useAdminAuditLogs() {
  const enabled = useIsAdmin();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const data = useQuery(adminAuditLogsQuery(enabled)).data;
  const auditLogs = enabled ? (data ?? NO_LOGS) : NO_LOGS;

  const clearAuditLogs = () =>
    void adminWrite<AuditLogRecord[], AuditLogRecord>({
      queryClient,
      key: queryKeys.adminAuditLogs,
      reportApiError,
      url: '/api/admin/audit-logs',
      method: 'DELETE',
      field: 'auditLog',
      apply: (_list, purgeRow) => [purgeRow],
    });

  return { auditLogs, clearAuditLogs };
}
