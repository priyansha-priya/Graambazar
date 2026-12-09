import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { ApiError, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminErrorMessage } from './adminOrdersQuery';

const SAVE_FAILED = 'Changes save nahi ho paaye. Please try again.';

/**
 * A server-first admin write: sends the request, and only when the server accepted it puts its
 * record (`response[field]`) into the cached data with `apply`. A refresh already on its way is
 * cancelled first so its older response cannot undo the change. A refusal shows the server's
 * message in the admin error banner; success clears the banner. Resolves true when saved.
 */
export async function adminWrite<D, R>(opts: {
  queryClient: QueryClient;
  key: QueryKey;
  reportApiError: (message: string | null) => void;
  url: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** The response field holding the saved record (`deleted` for a delete). */
  field: string;
  apply: (data: D, record: R) => D;
}): Promise<boolean> {
  const { queryClient, key, reportApiError, url, method, body, field, apply } = opts;
  try {
    const data = await apiSend<Record<string, unknown>>(url, method, body, SAVE_FAILED);
    const record = data?.[field] as R | undefined; // some routes reply null for a missing record
    if (record === undefined || record === null || record === false) throw new ApiError(SAVE_FAILED, 500);
    await queryClient.cancelQueries({ queryKey: key });
    // With no list loaded (its first load failed) there is nothing to apply to: load it again.
    if (queryClient.getQueryData<D>(key) === undefined) void queryClient.invalidateQueries({ queryKey: key });
    else queryClient.setQueryData<D>(key, (current) => (current === undefined ? current : apply(current, record)));
    // The dashboard figures may have changed too.
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary });
    reportApiError(null);
    return true;
  } catch (error) {
    reportApiError(adminErrorMessage(error));
    return false;
  }
}

/** `apply` helpers for a list of records with an `id`. */
export const replaceIn = <T extends { id: string }>(list: T[], record: T) => list.map((r) => (r.id === record.id ? record : r));
export const prependTo = <T extends { id: string }>(list: T[], record: T) => [record, ...list.filter((r) => r.id !== record.id)];
export const removeFrom = <T extends { id: string }>(list: T[], id: string) => list.filter((r) => r.id !== id);
