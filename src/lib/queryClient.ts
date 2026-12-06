import { QueryClient } from '@tanstack/react-query';

/**
 * Server data cache. Keys live in `queryKeys.ts` and are scoped by the signed-in user;
 * sign-out clears everything.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
    mutations: { retry: 0 },
  },
});
