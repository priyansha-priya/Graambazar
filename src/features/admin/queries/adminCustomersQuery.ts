import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { AdminCustomerRecord } from '../../../types/admin';

/** Older records carry the area as villageId / villageName only. */
export function normalizeAdminCustomer(customer: AdminCustomerRecord): AdminCustomerRecord {
  return {
    ...customer,
    pincode: customer.pincode || customer.villageId,
    city: customer.city || customer.villageName,
  };
}

/**
 * Every customer (`GET /api/admin/customers`). Shared by AdminContext (first-load skeleton, error
 * banner) and useAdminCustomers. Only an active admin loads it.
 */
export const adminCustomersQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminCustomers,
    queryFn: () =>
      apiGet<{ customers?: AdminCustomerRecord[] }>('/api/admin/customers', 'Unable to load customers.').then((d) =>
        (d.customers ?? []).map(normalizeAdminCustomer)
      ),
    enabled,
  });
