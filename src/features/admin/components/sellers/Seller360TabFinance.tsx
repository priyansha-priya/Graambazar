/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  IndianRupee,
  Info,
  RefreshCcw,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { SellerPayoutRecord } from '../../../../types/admin';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/feedback/EmptyState';
import { formatINR } from '../../../../utils/currency';
import { formatDateTime } from '../../../../utils/dates';
import { PAYOUT_STATUS_META } from '../finance/financeHelpers';
import { SellerFinancialSummary } from './seller360Helpers';

export interface Seller360TabFinanceProps {
  financials: SellerFinancialSummary;
  payouts: SellerPayoutRecord[];
  onInspectSettlement: (payout: SellerPayoutRecord) => void;
}

export const Seller360TabFinance: React.FC<Seller360TabFinanceProps> = ({
  financials,
  payouts,
  onInspectSettlement,
}) => {
  return (
    <div className="space-y-5 text-left text-xs">
      {/* Read-only Simulation Notice */}
      <div className="p-3 rounded-xl bg-info-soft border border-info-line text-info-ink flex items-start gap-2">
        <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
        <p>
          <strong>Read-Only Partner Financial Ledger:</strong> Displays partner-specific GMV, commission, refunds, adjustments, and settlement cycles from the Payments &amp; Finance ledger. Real bank disbursements are not triggered here.
        </p>
      </div>

      {/* 7 Financial Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <div className="bg-card rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Total Sales (GMV)</span>
            <TrendingUp className="w-4 h-4 text-brand-ink" />
          </div>
          <p className="text-lg font-black text-ink mt-1.5">
            {formatINR(financials.totalSalesGmvPaise)}
          </p>
        </div>

        <div className="bg-card rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Total Commission</span>
            <IndianRupee className="w-4 h-4 text-info" />
          </div>
          <p className="text-lg font-black text-info mt-1.5">
            {formatINR(financials.totalCommissionPaise)}
          </p>
        </div>

        <div className="bg-card rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Total Refunds</span>
            <RefreshCcw className="w-4 h-4 text-error" />
          </div>
          <p className="text-lg font-black text-error mt-1.5">
            {formatINR(financials.totalRefundsPaise)}
          </p>
        </div>

        <div className="bg-card rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Adjustments</span>
            <SlidersHorizontal className="w-4 h-4 text-ink-muted" />
          </div>
          <p className="text-lg font-black text-ink mt-1.5">
            {formatINR(financials.totalAdjustmentsPaise)}
          </p>
        </div>

        <div className="bg-brand-soft/50 rounded-xl border border-brand-soft-line p-3.5">
          <div className="flex items-center justify-between text-brand-ink">
            <span className="text-[11px] font-bold">Total Settled</span>
            <CheckCircle2 className="w-4 h-4 text-brand-ink" />
          </div>
          <p className="text-lg font-black text-brand-ink mt-1.5">
            {formatINR(financials.totalSettledPaise)}
          </p>
        </div>

        <div className="bg-card rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Pending Settlement</span>
            <Wallet className="w-4 h-4 text-warning" />
          </div>
          <p className="text-lg font-black text-warning mt-1.5">
            {formatINR(financials.pendingSettlementPaise)}
          </p>
        </div>

        <div className="bg-card rounded-xl border border-line p-3.5 col-span-2 sm:col-span-1 lg:col-span-2">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-semibold">Processing Settlement</span>
            <Clock className="w-4 h-4 text-info" />
          </div>
          <p className="text-lg font-black text-info mt-1.5">
            {formatINR(financials.processingSettlementPaise)}
          </p>
        </div>
      </div>

      {/* Settlement History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-ink">
            Settlement History ({payouts.length} Batch{payouts.length === 1 ? '' : 'es'})
          </h4>
        </div>

        {payouts.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-6 h-6" />}
            title="No settlement batches recorded yet"
            description="Weekly or cycle-based partner settlement batches will appear here once orders settle."
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block bg-card rounded-2xl border border-line overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line text-[11px]">
                    <tr>
                      <th className="py-3 px-3">Settlement ID</th>
                      <th className="py-3 px-3">Period / Date</th>
                      <th className="py-3 px-3 text-right">Gross</th>
                      <th className="py-3 px-3 text-right">Commission</th>
                      <th className="py-3 px-3 text-right">Adjustments</th>
                      <th className="py-3 px-3 text-right">Refund Ded.</th>
                      <th className="py-3 px-3 text-right">Net Payable</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">UTR / Ref</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {payouts.map((p) => {
                      const meta = PAYOUT_STATUS_META[p.status];
                      const displayDate = p.settledAt || p.settlementDate;
                      return (
                        <tr
                          key={p.id}
                          onClick={() => onInspectSettlement(p)}
                          className="hover:bg-page/80 cursor-pointer"
                        >
                          <td className="py-3 px-3 font-mono font-bold text-ink whitespace-nowrap">
                            {p.id}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <p className="font-semibold text-ink">{p.periodLabel}</p>
                            {displayDate && (
                              <p className="text-[10px] text-ink-muted">
                                {formatDateTime(displayDate).split(',')[0]}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-ink whitespace-nowrap">
                            {formatINR(p.grossAmountPaise)}
                          </td>
                          <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                            -{formatINR(p.commissionPaise)}
                          </td>
                          <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                            {(p.otherDeductionsPaise || 0) > 0
                              ? `-${formatINR(p.otherDeductionsPaise || 0)}`
                              : '₹0'}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            {p.refundDeductionsPaise > 0 ? (
                              <span className="text-error font-semibold">
                                -{formatINR(p.refundDeductionsPaise)}
                              </span>
                            ) : (
                              <span className="text-ink-muted">₹0</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-black text-brand-ink whitespace-nowrap">
                            {formatINR(p.netPayablePaise)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <Badge variant={meta.variant} size="sm" dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                            {p.utrNumber || '—'}
                          </td>
                          <td
                            className="py-3 px-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onInspectSettlement(p)}
                              leftIcon={<Eye className="w-3.5 h-3.5" />}
                            >
                              Details
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-2.5">
              {payouts.map((p) => {
                const meta = PAYOUT_STATUS_META[p.status];
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectSettlement(p)}
                    className="bg-card rounded-2xl border border-line p-3.5 space-y-2 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-ink">{p.id}</span>
                          <Badge variant={meta.variant} size="sm" dot>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-ink-muted mt-0.5">{p.periodLabel}</p>
                      </div>
                      <p className="text-base font-black text-brand-ink">
                        {formatINR(p.netPayablePaise)}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] p-2.5 rounded-xl bg-page border border-line">
                      <div>
                        <span className="text-ink-muted block">Gross</span>
                        <strong className="text-ink">{formatINR(p.grossAmountPaise)}</strong>
                      </div>
                      <div>
                        <span className="text-ink-muted block">Comm.</span>
                        <strong className="text-error">-{formatINR(p.commissionPaise)}</strong>
                      </div>
                      <div>
                        <span className="text-ink-muted block">UTR</span>
                        <strong className="font-mono text-ink truncate block">
                          {p.utrNumber || '—'}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
