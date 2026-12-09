import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { ApiError } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminErrorMessage } from './adminOrdersQuery';

/**
 * Shows a change to one record of a cached admin list at once, sends it, then puts the server's
 * record in its place (matched by `id`; for a new record `id` is the temporary one). A refused
 * write undoes only this record, shows the server's message in the admin error banner and reloads
 * the list. Resolves true when the server saved it.
 */
export async function optimisticWrite<T extends { id: string }>(opts: {
  queryClient: QueryClient;
  key: QueryKey;
  id: string;
  change: (list: T[]) => T[];
  send: () => Promise<T | undefined>;
  reportApiError: (message: string | null) => void;
}): Promise<boolean> {
  const { queryClient, key, id, change, send, reportApiError } = opts;
  // A refresh already on its way must not overwrite the change shown below.
  await queryClient.cancelQueries({ queryKey: key });
  const before = queryClient.getQueryData<T[]>(key)?.find((r) => r.id === id);
  queryClient.setQueryData<T[]>(key, (list) => change(list ?? []));
  try {
    const saved = await send();
    if (!saved) throw new ApiError('Changes save nahi ho paaye. Please try again.', 500);
    queryClient.setQueryData<T[]>(key, (list) => (list ?? []).map((r) => (r.id === id ? saved : r)));
    // The dashboard figures may have changed too.
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary });
    reportApiError(null);
    return true;
  } catch (error) {
    reportApiError(adminErrorMessage(error));
    queryClient.setQueryData<T[]>(key, (list) =>
      before ? (list ?? []).map((r) => (r.id === id ? before : r)) : (list ?? []).filter((r) => r.id !== id)
    );
    void queryClient.invalidateQueries({ queryKey: key });
    return false;
  }
}
