/**
 * Every query key in one place. Per-user data starts with the user's id, so another account
 * never sees the previous account's cache.
 */
export const queryKeys = {
  customerOrders: (uid: string) => ['me', uid, 'orders'] as const,
};
