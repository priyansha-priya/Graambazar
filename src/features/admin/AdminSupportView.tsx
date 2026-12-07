/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Headphones,
  CheckCircle2,
  ChevronRight,
  Phone,
  Search,
  AlertCircle,
  IndianRupee,
  RotateCcw,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useEngagement } from './queries/useEngagement';
import { SupportCaseRecord, SupportIssueType } from '../../types/admin';
import { Button } from '../../components/ui/Button';
import { Badge, BadgeVariant } from '../../components/ui/Badge';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/feedback/EmptyState';
import { VerticalBadge } from './components/VerticalBadge';
import { formatINR } from '../../utils/currency';
import { PageHeader } from '../../components/layout/PageHeader';

const ISSUE_TYPE_LABELS: Record<SupportIssueType, string> = {
  FOOD_QUALITY: 'Food Quality',
  MISSING_ITEM: 'Missing Item',
  DELIVERY_DELAY: 'Delivery Delay',
  PAYMENT_ISSUE: 'Payment Issue',
  DEFECTIVE_PRODUCT: 'Defective Product',
  WRONG_VARIANT: 'Wrong Variant / Size',
  DAMAGED_IN_TRANSIT: 'Damaged in Transit',
  WARRANTY_CLAIM: 'Warranty Claim',
  UDHARI_DISPUTE: 'Udhari Credit Dispute',
  OTHER: 'Other Grievance',
};

const CASE_STATUSES: ReadonlyArray<'ALL' | SupportCaseRecord['status']> = [
  'ALL',
  'OPEN',
  'INVESTIGATING',
  'REFUND_APPROVED',
  'RESOLVED',
  'CLOSED',
];

const CASE_STATUS_VARIANT: Record<SupportCaseRecord['status'], BadgeVariant> = {
  OPEN: 'warning',
  INVESTIGATING: 'info',
  REFUND_APPROVED: 'success',
  RESOLVED: 'success',
  CLOSED: 'neutral',
};

const caseStatusLabel = (status: SupportCaseRecord['status']) => {
  const text = status.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const issueLabel = (issue: SupportIssueType) => ISSUE_TYPE_LABELS[issue] || issue.replace(/_/g, ' ');

export const AdminSupportView: React.FC = () => {
  const { hasPermission, lastApiError } = useAdmin();
  const { supportCases, updateSupportCaseStatus } = useEngagement();

  const canManage = hasPermission('SUPPORT', 'manage');
  const canApproveRefund = hasPermission('SUPPORT', 'approve');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportCaseRecord['status']>('ALL');
  const [issueFilter, setIssueFilter] = useState<'ALL' | SupportIssueType>('ALL');
  const [selectedCase, setSelectedCase] = useState<SupportCaseRecord | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [refundAmountInr, setRefundAmountInr] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const shownError = formError || (saveFailed ? lastApiError || 'The case could not be updated. Please try again.' : null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openCaseDrawer = (c: SupportCaseRecord) => {
    setSelectedCase(c);
    setResolutionNotes(c.resolutionNotes || '');
    const defaultRefund = c.approvedRefundPaise ?? c.amountPaise;
    setRefundAmountInr((defaultRefund / 100).toFixed(2));
    setFormError(null);
    setSaveFailed(false);
  };

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supportCases.filter((c) => {
      const matchesSearch =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.orderId.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.customerPhone.toLowerCase().includes(q) ||
        c.sellerName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesIssue = issueFilter === 'ALL' || c.issueType === issueFilter;
      return matchesSearch && matchesStatus && matchesIssue;
    });
  }, [supportCases, searchQuery, statusFilter, issueFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'ALL' || issueFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setIssueFilter('ALL');
  };

  const handleUpdateStatus = async (status: SupportCaseRecord['status']) => {
    if (!selectedCase || !canManage) return;
    if (!resolutionNotes.trim()) {
      setFormError('Mandatory mediation remarks must be provided before updating case status.');
      return;
    }

    let approvedRefundPaise: number | undefined = undefined;
    if (status === 'REFUND_APPROVED') {
      if (!canApproveRefund) {
        setFormError('Your current role does not have permission to approve refunds or shop credits.');
        return;
      }
      const parsed = Number(refundAmountInr);
      if (Number.isNaN(parsed) || parsed < 0) {
        setFormError('Enter a valid non-negative refund amount in INR.');
        return;
      }
      const paise = Math.round(parsed * 100);
      if (paise > selectedCase.amountPaise) {
        setFormError(
          `Approved refund cannot exceed disputed order value (${formatINR(selectedCase.amountPaise)}).`
        );
        return;
      }
      approvedRefundPaise = paise;
    }

    if (saving) return;
    setSaveFailed(false);
    setSaving(true);
    const saved = await updateSupportCaseStatus(
      selectedCase.id,
      status,
      resolutionNotes.trim(),
      approvedRefundPaise
    ).finally(() => setSaving(false));
    if (!saved) {
      setSaveFailed(true);
      return;
    }
    setFeedback(
      status === 'REFUND_APPROVED' && approvedRefundPaise !== undefined
        ? `Case ${selectedCase.id} approved for ${formatINR(approvedRefundPaise)} refund/credit.`
        : `Support case ${selectedCase.id} updated to ${status.replace(/_/g, ' ')}.`
    );
    setSelectedCase(null);
    setResolutionNotes('');
    setRefundAmountInr('');
    setFormError(null);
    setTimeout(() => setFeedback(null), 4000);
  };

  const openCount = supportCases.filter(
    (c) => c.status === 'OPEN' || c.status === 'INVESTIGATING'
  ).length;

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <PageHeader
        title="Support cases"
        description="Food quality, missing items, wrong variants, defects and warranty claims across all sections."
        badge={<Badge variant={openCount > 0 ? 'warning' : 'neutral'} size="sm">{openCount} open of {supportCases.length}</Badge>}
        actions={
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search support cases"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search case, order, customer, shop..."
                  className="w-full h-10 pl-10 pr-4 bg-page border border-line rounded-full text-base sm:text-xs text-ink outline-none focus:border-brand"
                />
              </div>

              <select
                value={issueFilter}
                onChange={(e) => setIssueFilter(e.target.value as 'ALL' | SupportIssueType)}
                className="h-10 px-3 bg-page border border-line rounded-full text-base sm:text-xs font-semibold text-ink outline-none focus:border-brand"
              >
                <option value="ALL">All Issue Types</option>
                {(Object.keys(ISSUE_TYPE_LABELS) as SupportIssueType[]).map((key) => (
                  <option key={key} value={key}>
                    {ISSUE_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </>
        }
      />

      {/* Status Filter Pills */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CASE_STATUSES.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`min-h-10 pointer-coarse:min-h-11 px-3 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? 'bg-brand text-on-brand'
                  : 'bg-card text-ink-muted border border-line hover:bg-page'
              }`}
            >
              {status === 'ALL' ? 'All' : caseStatusLabel(status)}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Reset Filters
          </Button>
        )}
      </div>

      {feedback && (
        <div className="p-4 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-success" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
        {filteredCases.length > 0 ? (
          <>
            <div className="hidden md:block overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-2.5 px-3">Case &amp; order</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Partner</th>
                    <th className="py-2.5 px-3">Issue</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCases.map((c) => (
                    <tr key={c.id} onClick={() => openCaseDrawer(c)} className="hover:bg-page/80 cursor-pointer">
                      <td className="py-2.5 px-3">
                        <p className="font-mono font-bold text-ink max-w-[150px] truncate" title={c.id}>{c.id}</p>
                        <p className="text-xs font-mono text-ink-muted max-w-[150px] truncate" title={c.orderId}>{c.orderId}</p>
                      </td>
                      <td className="py-2.5 px-3 max-w-[170px]">
                        <p className="font-bold text-ink truncate" title={c.customerName}>{c.customerName || 'Customer'}</p>
                        <p className="text-xs text-ink-muted">{c.customerPhone}</p>
                      </td>
                      <td className="py-2.5 px-3 max-w-[170px]">
                        <p className="font-semibold text-ink mb-0.5 truncate" title={c.sellerName}>{c.sellerName}</p>
                        {c.vertical && <VerticalBadge vertical={c.vertical} />}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="neutral" size="sm">{issueLabel(c.issueType)}</Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap tabular-nums">
                        <p className="font-bold text-ink">{formatINR(c.amountPaise)}</p>
                        {c.approvedRefundPaise !== undefined && (
                          <p className="text-xs font-semibold text-success-ink">
                            Refund {formatINR(c.approvedRefundPaise)}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <Badge variant={CASE_STATUS_VARIANT[c.status]} size="sm" dot>
                          {caseStatusLabel(c.status)}
                        </Badge>
                      </td>
                      <td className="py-2.5 pl-1 pr-2 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCaseDrawer(c);
                          }}
                          aria-label={`Open case ${c.id}`}
                          className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 inline-flex items-center justify-center rounded-full text-ink-subtle hover:text-ink hover:bg-page cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden divide-y divide-line">
              {filteredCases.map((c) => (
                <li key={c.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink [overflow-wrap:anywhere]">{c.customerName || 'Customer'}</p>
                      <p className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                        {issueLabel(c.issueType)} · {c.sellerName}
                      </p>
                    </div>
                    <Badge variant={CASE_STATUS_VARIANT[c.status]} size="sm" dot>
                      {caseStatusLabel(c.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted line-clamp-2">{c.description}</p>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-ink-muted truncate">{c.orderId}</span>
                    <span className="font-bold text-ink tabular-nums shrink-0">{formatINR(c.amountPaise)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {c.customerPhone ? (
                      <a
                        href={`tel:${c.customerPhone}`}
                        className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card text-xs font-bold text-ink"
                      >
                        <Phone className="w-4 h-4" /> Call customer
                      </a>
                    ) : (
                      <span />
                    )}
                    <Button variant="primary" size="md" onClick={() => openCaseDrawer(c)}>
                      Open case
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="p-8">
            <EmptyState
              icon={<Headphones className="w-6 h-6" />}
              title="No support cases match your filter"
              description="Adjust your search query, status pill, or issue classification filter to inspect logged grievances."
              actionText={hasActiveFilters ? 'Reset Filters' : undefined}
              onAction={hasActiveFilters ? resetFilters : undefined}
            />
          </div>
        )}
      </div>

      <Drawer
        isOpen={!!selectedCase}
        onClose={() => {
          setSelectedCase(null);
          setFormError(null);
          setSaveFailed(false);
        }}
        title={selectedCase ? selectedCase.customerName || 'Customer' : 'Support case'}
        subtitle={selectedCase ? `${selectedCase.id} · ${caseStatusLabel(selectedCase.status)}` : undefined}
        footer={
          selectedCase && canManage && selectedCase.status !== 'CLOSED' ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={() => void handleUpdateStatus('INVESTIGATING')}
              >
                Mark investigating
              </Button>
              {canApproveRefund && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleUpdateStatus('REFUND_APPROVED')}
                >
                  Approve refund / credit
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                isLoading={saving}
                disabled={saving}
                onClick={() => void handleUpdateStatus('CLOSED')}
              >
                Close case
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedCase && (
          <div className="space-y-5 text-left">
            <div className="p-4 bg-page rounded-xl border border-line space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Order</p>
                  <p className="text-sm font-mono font-bold text-ink [overflow-wrap:anywhere]">
                    {selectedCase.orderId}
                  </p>
                </div>
                {selectedCase.vertical && <VerticalBadge vertical={selectedCase.vertical} />}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  Partner: <strong className="text-ink">{selectedCase.sellerName}</strong>
                </span>
                {selectedCase.customerPhone && (
                  <a
                    href={`tel:${selectedCase.customerPhone}`}
                    className="min-h-10 pointer-coarse:min-h-11 inline-flex items-center gap-1.5 px-3 rounded-xl border border-line bg-card font-bold text-ink"
                  >
                    <Phone className="w-3.5 h-3.5" /> {selectedCase.customerPhone}
                  </a>
                )}
              </div>
            </div>

            <div className="p-4 bg-card rounded-xl border border-line space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-ink">
                <span>{issueLabel(selectedCase.issueType)}</span>
                <span className="tabular-nums">Disputed {formatINR(selectedCase.amountPaise)}</span>
              </div>
              <p className="text-xs text-ink leading-relaxed">{selectedCase.description}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="support-refund" className="text-xs font-bold text-ink flex items-center justify-between">
                <span>Refund / shop credit (₹)</span>
                <span className="text-xs font-normal text-ink-muted">
                  Max {formatINR(selectedCase.amountPaise)}
                </span>
              </label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="support-refund"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={selectedCase.amountPaise / 100}
                  step="0.50"
                  value={refundAmountInr}
                  onChange={(e) => {
                    setRefundAmountInr(e.target.value);
                    setFormError(null);
                    setSaveFailed(false);
                  }}
                  disabled={!canApproveRefund || selectedCase.status === 'CLOSED'}
                  placeholder="Full or part refund"
                  className="w-full h-10 pl-9 pr-3 text-base sm:text-xs bg-page border border-line rounded-xl outline-none focus:border-brand disabled:opacity-60"
                />
              </div>
              <p className="text-xs text-ink-muted">
                Used by "Approve refund / credit". A part refund does not cancel the order.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="support-notes" className="text-xs font-bold text-ink block">
                Notes for the case log *
              </label>
              <textarea
                id="support-notes"
                value={resolutionNotes}
                onChange={(e) => {
                  setResolutionNotes(e.target.value);
                  setFormError(null);
                  setSaveFailed(false);
                }}
                rows={4}
                disabled={!canManage || selectedCase.status === 'CLOSED'}
                placeholder="What was agreed with the customer and the partner…"
                className="w-full p-3 text-base sm:text-xs bg-page border border-line rounded-xl outline-none focus:border-brand disabled:opacity-60"
              />
            </div>

            {shownError && (
              <div role="alert" className="p-3 bg-error-soft border border-error-line rounded-xl text-xs text-error-ink font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{shownError}</span>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
