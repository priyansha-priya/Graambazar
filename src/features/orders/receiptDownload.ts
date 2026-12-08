/**
 * Customer receipt PDF (backend GET /api/orders/:orderNumber/receipt): the order's customer or an
 * admin, once the order is delivered / picked up (status `completed`).
 */
export const receiptReady = (status: string) => status === 'completed';

/** Fetches the receipt and saves it as TZR-<order>.pdf. Throws an Error with a readable message. */
export async function downloadReceipt(orderNumber: string): Promise<void> {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/receipt`, { credentials: 'same-origin' });
  if (!response.ok) {
    if (response.status === 409) throw new Error('The receipt is ready once the order is delivered.');
    if (response.status === 401) throw new Error('Please sign in again to download the receipt.');
    if (response.status === 429) throw new Error('Too many downloads. Try again in a minute.');
    throw new Error('Could not download the receipt. Please try again.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TZR-${orderNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Phones open the file after the click; give them time before the URL goes away.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
