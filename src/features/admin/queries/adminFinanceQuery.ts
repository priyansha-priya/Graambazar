import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type {
  CancellationPolicyRuleRecord,
  FeeRuleRecord,
  OfferCouponRecord,
  PaymentTransactionRecord,
  RefundLedgerRecord,
  SellerPayoutRecord,
  TaxSlabRecord,
} from '../../../types/admin';

export type AdminFinance = {
  feeRules: FeeRuleRecord[];
  offers: OfferCouponRecord[];
  taxSlabs: TaxSlabRecord[];
  cancellationRules: CancellationPolicyRuleRecord[];
  payouts: SellerPayoutRecord[];
  paymentTransactions: PaymentTransactionRecord[];
  refundLedger: RefundLedgerRecord[];
};

/**
 * The finance lists in one request (`GET /api/admin/finance/summary`). Shared by AdminContext
 * (first-load skeleton, error banner, pending-payouts count) and useAdminFinance. Only an active
 * admin loads it.
 */
export const adminFinanceQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: queryKeys.adminFinance,
    queryFn: async (): Promise<AdminFinance> => {
      const d = await apiGet<Partial<AdminFinance>>('/api/admin/finance/summary', 'Unable to load finance data.');
      return {
        feeRules: d.feeRules ?? [],
        offers: d.offers ?? [],
        taxSlabs: d.taxSlabs ?? [],
        cancellationRules: d.cancellationRules ?? [],
        payouts: d.payouts ?? [],
        paymentTransactions: d.paymentTransactions ?? [],
        refundLedger: d.refundLedger ?? [],
      };
    },
    enabled,
  });
