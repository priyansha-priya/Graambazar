import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type { AdminCustomerRecord, AdminRole } from '../../../types/admin';
import { ApiError, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminCustomersQuery, normalizeAdminCustomer } from './adminCustomersQuery';
import { adminErrorMessage } from './adminOrdersQuery';

const NO_CUSTOMERS: AdminCustomerRecord[] = [];

/**
 * Admin customers and the two customer actions (block / restore, profile notes). Each action waits
 * for the server and then shows the saved customer; a refused one shows the server's message in the
 * admin error banner and resolves false. The server writes the audit row for both.
 */
export function useAdminCustomers() {
  const { dbProfile } = useAuth();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const enabled = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const query = useQuery(adminCustomersQuery(enabled));
  const customers = enabled ? (query.data ?? NO_CUSTOMERS) : NO_CUSTOMERS;

  const save = async (customerId: string, path: '/status' | '/notes', body: unknown): Promise<boolean> => {
    try {
      const { customer } = await apiSend<{ customer?: AdminCustomerRecord }>(
        `/api/admin/customers/${encodeURIComponent(customerId)}${path}`,
        'PATCH',
        body,
        'Changes save nahi ho paaye. Please try again.'
      );
      if (!customer) throw new ApiError('Changes save nahi ho paaye. Please try again.', 500);
      const saved = normalizeAdminCustomer(customer);
      // A refresh already on its way would put the old record back, so it is cancelled first.
      await queryClient.cancelQueries({ queryKey: queryKeys.adminCustomers });
      queryClient.setQueryData<AdminCustomerRecord[]>(queryKeys.adminCustomers, (list) =>
        list?.map((c) => (c.id === customerId ? saved : c))
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary });
      reportApiError(null);
      return true;
    } catch (error) {
      reportApiError(adminErrorMessage(error));
      return false;
    }
  };

  const toggleCustomerBlock = (customerId: string, block: boolean, reason: string) => save(customerId, '/status', { block, reason });
  const updateCustomerNotes = (customerId: string, notes: string) => save(customerId, '/notes', { notes });

  return { customers, toggleCustomerBlock, updateCustomerNotes };
}
