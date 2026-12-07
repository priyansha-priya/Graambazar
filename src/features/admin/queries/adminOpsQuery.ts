import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { AuditLogRecord, DeliveryPartnerRecord, SellerCoverageRecord } from '../../../types/admin';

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
