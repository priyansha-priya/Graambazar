import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type {
  AdminRole,
  CancellationPolicyRuleRecord,
  FeeRuleRecord,
  OfferCouponRecord,
  RefundLedgerRecord,
  SellerPayoutRecord,
  TaxSlabRecord,
} from '../../../types/admin';
import { queryKeys } from '../../../lib/queryKeys';
import { adminFinanceQuery, type AdminFinance } from './adminFinanceQuery';
import { adminWrite, prependTo, removeFrom, replaceIn } from './adminWrite';

const EMPTY: AdminFinance = {
  feeRules: [],
  offers: [],
  taxSlabs: [],
  cancellationRules: [],
  payouts: [],
  paymentTransactions: [],
  refundLedger: [],
};
type ListName = keyof AdminFinance;
type Method = 'POST' | 'PATCH' | 'DELETE';
const enc = encodeURIComponent;

/**
 * Admin finance: fee rules, offers, tax slabs, cancellation rules, payouts, payments and refunds.
 * Every write is server-first: the server validates, stores and audits, and only its reply changes
 * the list. Each resolves true when saved; a refusal shows the server's message in the admin error
 * banner.
 */
export function useAdminFinance() {
  const { dbProfile } = useAuth();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const enabled = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const query = useQuery(adminFinanceQuery(enabled));
  const finance = enabled ? (query.data ?? EMPTY) : EMPTY;

  /** Sends one write and applies the saved record (`field` in the reply) to one list. */
  const write = <R,>(list: ListName, url: string, method: Method, field: string, body: unknown, apply: (rows: never[], record: R) => unknown[]) =>
    adminWrite<AdminFinance, R>({
      queryClient,
      key: queryKeys.adminFinance,
      reportApiError,
      url,
      method,
      body,
      field,
      apply: (data, record) => ({ ...data, [list]: apply(data[list] as never[], record) }),
    });
  const create = <R extends { id: string }>(list: ListName, url: string, field: string, body: unknown) =>
    write<R>(list, url, 'POST', field, body, prependTo);
  const change = <R extends { id: string }>(list: ListName, url: string, field: string, body?: unknown, method: Method = 'PATCH') =>
    write<R>(list, url, method, field, body, replaceIn);
  const remove = (list: ListName, url: string, id: string) =>
    write<boolean>(list, url, 'DELETE', 'deleted', undefined, (rows) => removeFrom(rows as { id: string }[], id));

  // Fee rules
  const togglePilotShadowMode = (ruleId: string) => change<FeeRuleRecord>('feeRules', `/api/admin/fee-rules/${enc(ruleId)}/toggle-shadow`, 'feeRule');
  const createFeeRule = (rule: Omit<FeeRuleRecord, 'id' | 'status'>) => create<FeeRuleRecord>('feeRules', '/api/admin/fee-rules', 'feeRule', rule);
  const updateFeeRule = (ruleId: string, patch: Partial<FeeRuleRecord>) =>
    change<FeeRuleRecord>('feeRules', `/api/admin/fee-rules/${enc(ruleId)}`, 'feeRule', patch);
  const deprecateFeeRule = (ruleId: string) => change<FeeRuleRecord>('feeRules', `/api/admin/fee-rules/${enc(ruleId)}/toggle-status`, 'feeRule');

  // Offers & coupons
  const addOffer = (offer: Omit<OfferCouponRecord, 'id' | 'usedCount'>) =>
    create<OfferCouponRecord>('offers', '/api/admin/offers', 'offer', { ...offer, code: offer.code.trim().toUpperCase() });
  const updateOffer = (offerId: string, patch: Partial<OfferCouponRecord>) =>
    change<OfferCouponRecord>('offers', `/api/admin/offers/${enc(offerId)}`, 'offer', patch);
  const toggleOfferStatus = (offerId: string) => change<OfferCouponRecord>('offers', `/api/admin/offers/${enc(offerId)}/toggle`, 'offer');
  const deleteOffer = (offerId: string) => remove('offers', `/api/admin/offers/${enc(offerId)}`, offerId);

  // Tax slabs
  const addTaxSlab = (slab: Omit<TaxSlabRecord, 'id'>) => create<TaxSlabRecord>('taxSlabs', '/api/admin/tax-slabs', 'taxSlab', slab);
  const updateTaxSlab = (slabId: string, patch: Partial<TaxSlabRecord>) =>
    change<TaxSlabRecord>('taxSlabs', `/api/admin/tax-slabs/${enc(slabId)}`, 'taxSlab', patch);
  const toggleTaxSlabStatus = (slabId: string) => change<TaxSlabRecord>('taxSlabs', `/api/admin/tax-slabs/${enc(slabId)}/toggle`, 'taxSlab');
  const deleteTaxSlab = (slabId: string) => remove('taxSlabs', `/api/admin/tax-slabs/${enc(slabId)}`, slabId);

  // Cancellation rules
  const addCancellationRule = (rule: Omit<CancellationPolicyRuleRecord, 'id'>) =>
    create<CancellationPolicyRuleRecord>('cancellationRules', '/api/admin/cancellation-rules', 'cancellationRule', {
      ...rule,
      code: rule.code.trim().toUpperCase(),
    });
  const updateCancellationRule = (ruleId: string, patch: Partial<CancellationPolicyRuleRecord>) =>
    change<CancellationPolicyRuleRecord>('cancellationRules', `/api/admin/cancellation-rules/${enc(ruleId)}`, 'cancellationRule', patch);
  const toggleCancellationRuleStatus = (ruleId: string) =>
    change<CancellationPolicyRuleRecord>('cancellationRules', `/api/admin/cancellation-rules/${enc(ruleId)}/toggle`, 'cancellationRule');
  const deleteCancellationRule = (ruleId: string) => remove('cancellationRules', `/api/admin/cancellation-rules/${enc(ruleId)}`, ruleId);

  // Payouts and refunds: the server records the history entry and the audit row.
  const settleSellerPayout = (
    payoutId: string,
    payload: { paymentMode: SellerPayoutRecord['paymentMode']; utrNumber: string; notes?: string }
  ) => change<SellerPayoutRecord>('payouts', `/api/admin/payouts/${enc(payoutId)}/settle`, 'payout', payload, 'POST');
  const markPayoutProcessing = (payoutId: string) => change<SellerPayoutRecord>('payouts', `/api/admin/payouts/${enc(payoutId)}/processing`, 'payout');
  const updateRefundStatus = async (refundId: string, status: RefundLedgerRecord['status'], reason?: string) => {
    const saved = await change<RefundLedgerRecord>('refundLedger', `/api/admin/refunds/${enc(refundId)}/status`, 'refund', { status, reason });
    // Any status change can move the order's payment status and refundedPaise on the server.
    if (saved) void queryClient.invalidateQueries({ queryKey: queryKeys.adminOrders });
    return saved;
  };

  return {
    ...finance,
    togglePilotShadowMode,
    createFeeRule,
    updateFeeRule,
    deprecateFeeRule,
    addOffer,
    updateOffer,
    toggleOfferStatus,
    deleteOffer,
    addTaxSlab,
    updateTaxSlab,
    toggleTaxSlabStatus,
    deleteTaxSlab,
    addCancellationRule,
    updateCancellationRule,
    toggleCancellationRuleStatus,
    deleteCancellationRule,
    settleSellerPayout,
    markPayoutProcessing,
    updateRefundStatus,
  };
}
