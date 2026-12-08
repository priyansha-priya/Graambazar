/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { RefundLedgerRecord, SellerPayoutRecord } from '../../../../types/admin';
import { Modal } from '../../../../components/ui/Modal';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Select } from '../../../../components/ui/Select';
import { formatINR } from '../../../../utils/currency';
import { REFUND_CHANNEL_LABELS } from './financeHelpers';

const SAVE_FAILED = 'The server did not save this change. Please try again.';

/* ============================================================================
 * 1. RECORD SETTLEMENT & UTR CONFIRMATION MODAL
 * ========================================================================== */

export interface SettlePayoutModalProps {
  payout: SellerPayoutRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmSettle: (
    payoutId: string,
    payload: {
      paymentMode: SellerPayoutRecord['paymentMode'];
      utrNumber: string;
      notes?: string;
    }
  ) => Promise<boolean>;
  /** The server's message for the last refused request, shown when saving fails. */
  serverError?: string | null;
}

export const SettlePayoutModal: React.FC<SettlePayoutModalProps> = ({
  payout,
  isOpen,
  onClose,
  onConfirmSettle,
  serverError,
}) => {
  const [paymentMode, setPaymentMode] = useState<SellerPayoutRecord['paymentMode']>('NEFT_IMPS');
  const [utrNumber, setUtrNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const shownError = errorMsg || (saveFailed ? serverError || SAVE_FAILED : '');

  useEffect(() => {
    if (payout && isOpen) {
      setPaymentMode(payout.paymentMode);
      setUtrNumber(payout.utrNumber || '');
      setNotes(payout.notes || '');
      setErrorMsg('');
      setSaveFailed(false);
    }
  }, [payout, isOpen]);

  if (!payout) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utrNumber.trim()) {
      setErrorMsg('Enter a valid Bank UTR / UPI Reference number before settling.');
      return;
    }
    setSaveFailed(false);
    setSaving(true);
    const ok = await onConfirmSettle(payout.id, {
      paymentMode,
      utrNumber: utrNumber.trim().toUpperCase(),
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    onClose();
  };

  return (
    <Modal
      hideClose
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Partner Settlement & Record UTR"
      description={`${payout.sellerName} (${payout.id}) • ${payout.periodLabel}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="p-3 bg-info-soft border border-info-line rounded-xl flex items-start gap-2.5 text-xs text-info-ink">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-info" />
          <p>
            <strong>Records the transfer only:</strong> saves the UTR proof and marks this batch as Settled. It does not send money; make the bank or UPI transfer first.
          </p>
        </div>

        {/* Accounting Recap */}
        <div className="p-3.5 bg-page border border-line rounded-xl space-y-1.5 text-xs">
          <div className="flex justify-between text-ink-muted">
            <span>Gross Sales ({payout.ordersCount} orders)</span>
            <span className="font-semibold text-ink">{formatINR(payout.grossAmountPaise)}</span>
          </div>
          <div className="flex justify-between text-ink-muted">
            <span>Commission &amp; Deductions</span>
            <span className="font-semibold text-error">
              -
              {formatINR(
                payout.commissionPaise +
                  payout.refundDeductionsPaise +
                  (payout.otherDeductionsPaise || 0)
              )}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-line">
            <span className="font-bold text-ink">Net Settlement Payable</span>
            <span className="text-base font-black text-brand-ink">
              {formatINR(payout.netPayablePaise)}
            </span>
          </div>
        </div>

        {shownError && (
          <div className="p-3 rounded-xl bg-error-soft border border-error-line text-error-ink text-xs font-semibold">
            {shownError}
          </div>
        )}

        <Select
          label="Transfer Mode"
          required
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value as SellerPayoutRecord['paymentMode'])}
          options={[
            { value: 'NEFT_IMPS', label: 'NEFT / IMPS Bank Transfer' },
            { value: 'UPI', label: 'Direct Merchant UPI' },
            { value: 'CASH_SETTLEMENT', label: 'Cash Settlement' },
          ]}
        />

        <Input
          label="UTR / Bank Reference Number"
          placeholder="e.g. UTR632290184712"
          value={utrNumber}
          onChange={(e) => {
            setUtrNumber(e.target.value);
            setErrorMsg('');
          }}
          required
        />

        <Input
          label="Finance Remarks (Optional)"
          placeholder="e.g. Settled to registered cooperative bank account"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button variant="secondary" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            isLoading={saving}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            Confirm &amp; Mark Settled
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/* ============================================================================
 * 2. MARK SETTLEMENT PROCESSING CONFIRMATION MODAL
 * ========================================================================== */

export interface MarkProcessingModalProps {
  payout: SellerPayoutRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmProcessing: (payoutId: string) => Promise<boolean>;
  serverError?: string | null;
}

export const MarkProcessingModal: React.FC<MarkProcessingModalProps> = ({
  payout,
  isOpen,
  onClose,
  onConfirmProcessing,
  serverError,
}) => {
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const shownError = saveFailed ? serverError || SAVE_FAILED : '';

  useEffect(() => {
    if (isOpen) setSaveFailed(false);
  }, [isOpen, payout?.id]);

  if (!payout) return null;

  return (
    <Modal
      hideClose
      isOpen={isOpen}
      onClose={onClose}
      title="Move Batch to Processing?"
      description={`${payout.sellerName} • ${payout.id}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={saving}
            onClick={async () => {
              setSaveFailed(false);
              setSaving(true);
              const ok = await onConfirmProcessing(payout.id);
              setSaving(false);
              if (ok) onClose();
              else setSaveFailed(true);
            }}
          >
            Mark as Processing
          </Button>
        </>
      }
    >
      {shownError && (
        <p className="mb-3 p-2.5 rounded-xl bg-error-soft text-error text-xs font-semibold text-left">{shownError}</p>
      )}
      <div className="flex items-start gap-3 text-left text-xs">
        <div className="w-9 h-9 rounded-full bg-warning-soft text-warning flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <p className="font-bold text-ink">
            Queue {formatINR(payout.netPayablePaise)} for Disbursement
          </p>
          <p className="text-ink-muted leading-relaxed">
            This marks batch <strong>{payout.id}</strong> ({payout.ordersCount} orders) as{' '}
            <strong>Processing</strong> so finance operators can complete the bank/UPI transfer and record the UTR reference.
          </p>
        </div>
      </div>
    </Modal>
  );
};

/* ============================================================================
 * 3. REFUND APPROVE / REJECT CONFIRMATION MODAL
 * ========================================================================== */

export interface RefundDecisionModalProps {
  refund: RefundLedgerRecord | null;
  mode: 'APPROVE' | 'REJECT' | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDecision: (
    refundId: string,
    status: RefundLedgerRecord['status'],
    reason?: string
  ) => Promise<boolean>;
  serverError?: string | null;
}

const REJECTION_PRESETS = [
  'Outside permitted return/dispute window',
  'Delivery OTP & item handover confirmed without issue',
  'Insufficient proof provided for quality claim',
  'Duplicate refund claim already settled on order',
];

export const RefundDecisionModal: React.FC<RefundDecisionModalProps> = ({
  refund,
  mode,
  isOpen,
  onClose,
  onConfirmDecision,
  serverError,
}) => {
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const shownError = errorMsg || (saveFailed ? serverError || SAVE_FAILED : '');

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setErrorMsg('');
      setSaveFailed(false);
    }
  }, [isOpen, refund?.id, mode]);

  if (!refund || !mode) return null;

  const isReject = mode === 'REJECT';

  const handleConfirm = async () => {
    if (isReject && !reason.trim()) {
      setErrorMsg('A mandatory rejection reason is required for audit compliance.');
      return;
    }
    setSaveFailed(false);
    setSaving(true);
    const ok = await onConfirmDecision(
      refund.id,
      isReject ? 'REJECTED' : 'PROCESSED',
      reason.trim() ||
        (isReject
          ? undefined
          : `Approved refund of ${formatINR(refund.amountPaise)} via ${
              REFUND_CHANNEL_LABELS[refund.refundChannel]
            }`)
    );
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    onClose();
  };

  return (
    <Modal
      hideClose
      isOpen={isOpen}
      onClose={onClose}
      title={isReject ? 'Reject Refund Request' : 'Approve & Complete Refund'}
      description={`${refund.id} • Order ${refund.orderId}`}
      size="md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={isReject ? 'destructive' : 'primary'}
            size="sm"
            onClick={handleConfirm}
            isLoading={saving}
            leftIcon={
              isReject ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />
            }
          >
            {isReject ? 'Confirm Rejection' : 'Confirm Refund Approval'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-left text-xs">
        {isReject ? (
          <div className="p-3 bg-error-soft border border-error-line rounded-xl flex items-start gap-2.5 text-error-ink">
            <ShieldAlert className="w-4 h-4 text-error shrink-0 mt-0.5" />
            <p>
              Rejecting refund <strong>{refund.id}</strong> for{' '}
              <strong>{refund.customerName}</strong> requires a clear compliance justification recorded in the audit trail.
            </p>
          </div>
        ) : (
          <div className="p-3 bg-info-soft border border-info-line rounded-xl flex items-start gap-2.5 text-info-ink">
            <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
            <p>
              <strong>Records the refund only:</strong> marks refund{' '}
              <strong>{refund.id}</strong> as Completed. It does not send money; pay the customer back first.
            </p>
          </div>
        )}

        <div className="p-3.5 bg-page border border-line rounded-xl space-y-2">
          <div className="flex justify-between">
            <span className="text-ink-muted">Customer</span>
            <span className="font-bold text-ink">{refund.customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Partner</span>
            <span className="font-semibold text-ink">{refund.sellerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Refund Channel</span>
            <span className="font-semibold text-ink">
              {REFUND_CHANNEL_LABELS[refund.refundChannel]}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-line">
            <span className="font-bold text-ink">Refund Amount</span>
            <span className="text-base font-black text-error">
              {formatINR(refund.amountPaise)}
            </span>
          </div>
        </div>

        {shownError && (
          <div className="p-2.5 bg-error-soft text-error rounded-xl font-semibold">
            {shownError}
          </div>
        )}

        {isReject ? (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5">
              Mandatory Rejection Reason *
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {REJECTION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setErrorMsg('');
                  }}
                  className="text-xs px-2.5 py-1 rounded-full bg-page border border-line text-ink-muted hover:border-error hover:text-error transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErrorMsg('');
              }}
              placeholder="Explain why this refund request is rejected..."
              className="w-full p-3 text-base sm:text-xs bg-page border border-line rounded-xl outline-none focus:border-error focus:bg-card"
            />
          </div>
        ) : (
          <Input
            label="Approval Note / Reference (Optional)"
            placeholder="e.g., Verified with merchant and approved for UPI refund"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </div>
    </Modal>
  );
};
