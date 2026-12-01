import type { CustomerOrder } from '../../types/customerOrders';

/** Badge colours for an order's status (display only; the wording comes from the server). */
export function orderStatusTone(order: Pick<CustomerOrder, 'status' | 'progress'>): string {
  if (order.progress.some((s) => s.state === 'stopped')) return 'bg-error-soft text-error-ink';
  if (order.status === 'completed') return 'bg-surface-muted text-ink-muted';
  if (order.status === 'placed' || order.status === 'pending') return 'bg-warning-soft text-warning-ink';
  return 'bg-brand-soft text-brand-ink';
}

/** "1 Dec, 7:42 pm" in Indian English. */
export function formatOrderTime(iso: string | undefined): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso)
  );
}

export const paymentMethodLabel = (method: string) =>
  ({ COD: 'Cash on delivery', SELLER_UPI: 'UPI to the shop', UDHAR: 'Udhari' })[method] ?? method;
