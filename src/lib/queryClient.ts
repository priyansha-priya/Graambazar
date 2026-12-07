import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

/**
 * Server data cache. Keys live in `queryKeys.ts` and are scoped by the signed-in user;
 * sign-out clears everything.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // One retry for network or server errors; a 4xx answer won't change on retry.
      retry: (failures, error) => failures < 1 && !(error instanceof ApiError && error.status < 500),
      refetchOnWindowFocus: true,
    },
    mutations: { retry: 0 },
  },
});
