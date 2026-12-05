/**
 * Sellers are called "Partners" on screen. Stored values (audit action types such as
 * `SELLER_PAUSED`, entity names, the `SELLER` role) keep "seller"; this only changes how they read.
 */
export const partnerLabel = (value: string): string =>
  value.replace(/seller/gi, (word) =>
    word === word.toUpperCase() ? 'PARTNER' : word[0] === 'S' ? 'Partner' : 'partner'
  );
