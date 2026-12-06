/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CheckCircle,
  CheckCircle2,
  Circle,
  FileText,
  Eye,
  Check,
  ShieldCheck,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { SellerApplication, ApplicationStatus, KycDocCode } from '../../types/admin';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/feedback/EmptyState';
import { VerticalBadge } from './components/VerticalBadge';
import { DocumentPreviewModal, KycDocType } from './components/DocumentPreviewModal';

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending review',
  APPROVED: 'Approved',
  CHANGES_REQUESTED: 'Changes requested',
  REJECTED: 'Rejected',
};

const statusVariant = (status: ApplicationStatus) =>
  status === 'APPROVED' ? 'success' : status === 'PENDING_REVIEW' ? 'warning' : status === 'DRAFT' ? 'info' : 'error';

const NOT_ADDED = <span className="font-normal italic text-ink-muted">Not added yet</span>;

const DOC_LABELS: Record<KycDocCode, string> = {
  FSSAI: 'FSSAI License',
  AADHAAR: 'Aadhaar (Masked)',
  PAN: 'PAN Card',
  STORE_PHOTO: 'Storefront Photo',
  GST_TRADE: 'GST / Trade License',
  AGRI_LICENSE: 'Agri Input License',
};

export const AdminSellerApplicationsView: React.FC = () => {
  const {
    applications,
    verticalConfigs,
    reviewApplication,
    refreshApplications,
    toggleApplicationDocVerified,
    rejectApplicationDoc,
    getApplicationDocumentLink,
    saveApplicationAssistNotes,
    lastApiError,
    hasPermission,
  } = useAdmin();

  const canApprove = hasPermission('APPLICATIONS', 'approve');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [deciding, setDeciding] = useState<ApplicationStatus | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [refreshingApp, setRefreshingApp] = useState(false);
  const [assistNotes, setAssistNotes] = useState('');
  const [assistState, setAssistState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Lightbox state
  const [previewDocModalOpen, setPreviewDocModalOpen] = useState(false);
  const [previewInitialDoc, setPreviewInitialDoc] = useState<KycDocType>('AADHAAR');

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const getRequiredDocs = (app: SellerApplication): KycDocCode[] => {
    if (app.requiredDocuments?.length) return app.requiredDocuments;
    const vCfg = verticalConfigs.find((v) => v.id === app.vertical);
    if (vCfg?.requiredKycDocs?.length) return vCfg.requiredKycDocs;
    return app.vertical === 'FOOD'
      ? ['FSSAI', 'AADHAAR', 'PAN', 'STORE_PHOTO']
      : ['AADHAAR', 'PAN', 'STORE_PHOTO'];
  };

  const openDocPreview = (docType: KycDocType) => {
    setPreviewInitialDoc(docType);
    setPreviewDocModalOpen(true);
  };

  const filteredApps = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return applications.filter((app) => {
      const matchS = statusFilter === 'ALL' || app.status === statusFilter;
      const matchV =
        verticalFilter === 'ALL' ||
        app.vertical === verticalFilter ||
        Boolean(app.supportedVerticals?.includes(verticalFilter));
      const matchQ =
        !q ||
        app.businessName.toLowerCase().includes(q) ||
        app.applicantName.toLowerCase().includes(q) ||
        app.villageName.toLowerCase().includes(q) ||
        (app.city ?? '').toLowerCase().includes(q) ||
        (app.pincode ?? app.villageId).includes(q) ||
        app.phone.includes(q);
      return matchS && matchV && matchQ;
    });
  }, [applications, statusFilter, verticalFilter, searchQuery]);

  const neverSubmitted = Boolean(selectedApp && !selectedApp.submittedAt);

  const handleSaveAssistNotes = async () => {
    if (!selectedApp || assistState === 'saving') return;
    setAssistState('saving');
    const ok = await saveApplicationAssistNotes(selectedApp.id, assistNotes.trim());
    setAssistState(ok ? 'saved' : 'error');
  };

  const handleDecision = async (status: ApplicationStatus) => {
    if (!selectedApp || deciding) return;
    if ((status === 'REJECTED' || status === 'CHANGES_REQUESTED') && !reviewNotes.trim()) {
      setReviewError('Please provide mandatory review notes explaining the rejection or required changes.');
      return;
    }

    setDeciding(status);
    setReviewError('');
    const res = await reviewApplication(
      selectedApp.id,
      status,
      reviewNotes.trim() || `Approved on ${new Date().toLocaleDateString()}`
    );
    setDeciding(null);

    if (!res.success) {
      setReviewError(res.message);
      return;
    }
    const email = 'The partner will get an email.';
    setFeedbackMsg(
      res.createdSeller
        ? `Store ${res.createdSeller.name} created (paused). ${email}`
        : status === 'APPROVED'
        ? `${selectedApp.businessName} approved. ${email}`
        : status === 'CHANGES_REQUESTED'
        ? `Changes requested from ${selectedApp.businessName}. ${email}`
        : `${selectedApp.businessName} rejected. ${email}`
    );
    setSelectedAppId(null);
    setReviewNotes('');
    setTimeout(() => setFeedbackMsg(null), 6000);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-black text-ink">Partner Applications & Vertical KYC Review</h1>
            <Badge variant="primary">Conditional KYC Engine</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Verify vertical-specific licenses (FSSAI for Food, Agri License for Seeds, GST/Trade for Retail) and bank payout credentials.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {(['ALL', 'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED'] as const).map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  statusFilter === status
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink-muted hover:bg-line'
                }`}
              >
                {status === 'ALL' ? 'All' : STATUS_LABELS[status]}
              </button>
            )
          )}
        </div>
      </div>

      {/* Search & Vertical Filter */}
      <div className="bg-card rounded-2xl border border-line p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search business name, applicant, phone, city, or pincode..."
            className="w-full h-10 pl-10 pr-4 bg-page border border-line rounded-xl text-xs text-ink outline-none focus:border-brand focus:bg-card"
          />
        </div>
        <select
          value={verticalFilter}
          onChange={(e) => setVerticalFilter(e.target.value)}
          className="h-10 px-3 bg-page border border-line rounded-xl text-xs text-ink outline-none focus:border-brand cursor-pointer sm:w-56"
        >
          <option value="ALL">All Verticals</option>
          {verticalConfigs.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
      </div>

      {feedbackMsg && (
        <div className="p-4 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-success" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Applications Table */}
      {filteredApps.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="w-7 h-7" />}
          title="No partner applications found"
          description="All matching partner onboarding applications have been processed or filtered out."
        />
      ) : (
        <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                <tr>
                  <th className="py-3.5 px-4">Business / Applicant</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Verticals & Type</th>
                  <th className="py-3.5 px-4">KYC Progress</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredApps.map((app) => {
                  const reqDocs = getRequiredDocs(app);
                  const verifiedCount = reqDocs.filter((d) => app.verifiedDocs?.[d]).length;
                  const verts = app.supportedVerticals?.length ? app.supportedVerticals : [app.vertical];

                  return (
                    <tr key={app.id} className="hover:bg-page/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-ink">{app.businessName}</p>
                        <p className="text-[11px] text-ink-muted">{app.applicantName} • {app.phone}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-ink">{app.city || app.villageName}</p>
                        <p className="text-[11px] text-ink-muted font-mono">{app.pincode ?? app.villageId}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {verts.map((v) => (
                            <VerticalBadge key={v} vertical={v} />
                          ))}
                        </div>
                        {app.businessType && (
                          <span className="text-[10px] text-ink-muted mt-1 block">
                            {app.businessType.replace(/_/g, ' ')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-ink">
                          {verifiedCount} / {reqDocs.length} Docs Verified
                        </span>
                        <div className="w-28 h-1.5 bg-line rounded-full mt-1 overflow-hidden">
                          <div
                            className="h-full bg-brand rounded-full"
                            style={{ width: `${Math.round((verifiedCount / Math.max(1, reqDocs.length)) * 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={statusVariant(app.status)} size="sm" dot>
                          {STATUS_LABELS[app.status]}
                        </Badge>
                        {app.status === 'DRAFT' && app.progress && (
                          <span className="text-[10px] text-ink-muted mt-1 block">{app.progress.percent}% set up</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedAppId(app.id);
                            // Notes belong to one decision: start empty (the last note is shown above the box).
                            setReviewNotes('');
                            setReviewError('');
                            setAssistNotes(app.assistNotes || '');
                            setAssistState('idle');
                            // Show the cached row at once, then the server's latest for this partner.
                            setRefreshingApp(true);
                            void refreshApplications(app.id).then((fresh) => {
                              setRefreshingApp(false);
                              // Keep notes the admin has started typing; otherwise show the fresh ones.
                              if (fresh) setAssistNotes((cur) => (cur === (app.assistNotes || '') ? fresh.assistNotes || '' : cur));
                            });
                          }}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Inspect KYC
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KYC Inspection Drawer */}
      <Drawer
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        title={selectedApp ? `KYC Dossier: ${selectedApp.businessName}` : 'KYC Review'}
        width="max-w-lg"
      >
        {selectedApp && (
          <div className="space-y-6 text-left">
            <div className="p-4 bg-page rounded-xl border border-line flex items-center justify-between">
              <div>
                <p className="text-xs text-ink-muted">Application ID</p>
                <p className="text-sm font-mono font-bold text-ink">{selectedApp.referenceCode ?? selectedApp.id}</p>
                {selectedApp.previousApplicationId && (
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    Carried over from{' '}
                    <span className="font-mono">
                      {applications.find((a) => a.id === selectedApp.previousApplicationId)?.referenceCode ?? 'a rejected registration'}
                    </span>
                    : documents that were not rejected were kept
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge variant={statusVariant(selectedApp.status)}>{STATUS_LABELS[selectedApp.status]}</Badge>
                {refreshingApp && <span className="text-[10px] text-ink-muted">Updating…</span>}
              </div>
            </div>

            {selectedApp.status === 'DRAFT' && (
              <div className="space-y-3 p-4 bg-info-soft rounded-xl border border-line">
                <div>
                  <p className="text-xs font-bold text-ink">Not sent for review yet</p>
                  <p className="text-[11px] text-ink-muted">
                    The partner started registering and has not finished. Call them on {selectedApp.phone} to help.
                  </p>
                </div>
                {selectedApp.progress && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-ink">Setup checklist · {selectedApp.progress.percent}% done</p>
                    <ul className="space-y-1">
                      {selectedApp.progress.steps.map((step) => (
                        <li key={step.key} className="flex items-center gap-2 text-xs">
                          {step.done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-label="Done" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-ink-subtle shrink-0" aria-label="Not done" />
                          )}
                          <span className={step.done ? 'text-ink' : 'text-ink-muted'}>{step.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="assist-notes" className="text-[11px] font-bold text-ink block">
                    Notes for helping this partner (team only)
                  </label>
                  <textarea
                    id="assist-notes"
                    value={assistNotes}
                    onChange={(e) => {
                      setAssistNotes(e.target.value);
                      setAssistState('idle');
                    }}
                    maxLength={2000}
                    rows={3}
                    placeholder="e.g. Called on Monday, will send the FSSAI licence photo tomorrow"
                    className="w-full p-3 text-xs bg-card border border-line rounded-xl outline-none focus:border-brand"
                  />
                  <div className="flex items-center justify-end gap-2">
                    {assistState === 'saved' && <span className="text-[11px] text-success font-semibold">Saved</span>}
                    {assistState === 'error' && (
                      <span className="text-[11px] text-error font-semibold" role="alert">
                        {lastApiError || 'Could not save the notes.'}
                      </span>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      isLoading={assistState === 'saving'}
                      disabled={assistState === 'saving' || assistNotes.trim() === (selectedApp.assistNotes ?? '')}
                      onClick={() => void handleSaveAssistNotes()}
                    >
                      Save notes
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Merchant Identity */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                1. Merchant Identity & Multi-Vertical Scope
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs bg-card p-3.5 rounded-xl border border-line">
                <div>
                  <span className="text-ink-muted">Owner:</span>
                  <p className="font-bold text-ink">{selectedApp.applicantName}</p>
                </div>
                <div>
                  <span className="text-ink-muted">Phone:</span>
                  <p className="font-bold text-ink">{selectedApp.phone}</p>
                </div>
                <div>
                  <span className="text-ink-muted">Address:</span>
                  <p className="font-bold text-ink">
                    {selectedApp.addressLine ? (
                      [selectedApp.addressLine, selectedApp.villageName, selectedApp.city, selectedApp.state]
                        .filter((part, i, all) => part && all.indexOf(part) === i)
                        .join(', ')
                    ) : (
                      NOT_ADDED
                    )}{' '}
                    <span className="font-mono">{selectedApp.pincode ?? selectedApp.villageId}</span>
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Business Type:</span>
                  <p className="font-bold text-ink">
                    {(selectedApp.businessType || 'STORE').replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-ink-muted block mb-1">Requested Verticals:</span>
                  <div className="flex flex-wrap gap-1">
                    {(selectedApp.supportedVerticals || [selectedApp.vertical]).map((v) => (
                      <VerticalBadge key={v} vertical={v} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Conditional KYC Documents */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                  2. Required Compliance Documents ({selectedApp.vertical})
                </h4>
                <span className="text-[10px] text-brand-ink font-bold">
                  {getRequiredDocs(selectedApp).filter((d) => selectedApp.verifiedDocs?.[d]).length}/
                  {getRequiredDocs(selectedApp).length} Verified
                </span>
              </div>

              <div className="space-y-2">
                {getRequiredDocs(selectedApp).map((docCode) => {
                  const isVerified = Boolean(selectedApp.verifiedDocs?.[docCode]);
                  const uploaded = selectedApp.documents?.find((d) => d.docCode === docCode);
                  return (
                    <div
                      key={docCode}
                      className="p-3 bg-page rounded-xl border border-line flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        {isVerified ? (
                          <ShieldCheck className="w-4 h-4 text-success" />
                        ) : uploaded?.status === 'REJECTED' ? (
                          <XCircle className="w-4 h-4 text-error" />
                        ) : (
                          <FileText className="w-4 h-4 text-warning" />
                        )}
                        <div>
                          <p className="text-xs font-bold text-ink">{DOC_LABELS[docCode]}</p>
                          <p className="text-[11px] text-ink-muted">
                            {isVerified
                              ? 'Verified & Logged'
                              : uploaded?.status === 'REJECTED'
                              ? `Not accepted${uploaded.rejectionReason ? `: ${uploaded.rejectionReason}` : ''}`
                              : !uploaded
                              ? 'Not uploaded yet'
                              : uploaded.hasFile
                              ? 'Uploaded · pending inspection'
                              : 'No stored file (demo record)'}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openDocPreview(docCode)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Inspect
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bank Details */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                3. Payout Bank Account Details
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs bg-card p-3.5 rounded-xl border border-line">
                <div>
                  <span className="text-ink-muted">Account Holder:</span>
                  <p className="font-bold text-ink">{selectedApp.bankAccountHolder || NOT_ADDED}</p>
                </div>
                <div>
                  <span className="text-ink-muted">IFSC Code:</span>
                  <p className="font-mono font-bold text-ink">{selectedApp.ifscCode || NOT_ADDED}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-ink-muted">Account Number:</span>
                  <p className="font-mono font-bold text-ink">{selectedApp.bankAccountNumber || NOT_ADDED}</p>
                </div>
              </div>
            </div>

            {/* Review Notes */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-ink block">
                Official Review Notes & Audit Remarks
              </label>
              {selectedApp.reviewNotes && (
                <p className="text-[11px] text-ink-muted">
                  Last note
                  {selectedApp.reviewedAt ? ` (${new Date(selectedApp.reviewedAt).toLocaleDateString('en-IN')})` : ''}:{' '}
                  {selectedApp.reviewNotes}
                </p>
              )}
              {reviewError && (
                <div className="p-2.5 bg-error-soft text-error text-xs font-semibold rounded-xl">
                  {reviewError}
                </div>
              )}
              <textarea
                value={reviewNotes}
                onChange={(e) => {
                  setReviewNotes(e.target.value);
                  setReviewError('');
                }}
                rows={3}
                placeholder="Enter audit remarks or required corrections..."
                className="w-full p-3 text-xs bg-page border border-line rounded-xl outline-none focus:border-brand"
              />
            </div>

            {/* Never sent for review (a draft, or a rejected draft): the server only allows rejecting it.
                Approved: the store is open, so the decision can't change (suspend the store instead). */}
            {selectedApp.status === 'APPROVED' && (
              <p className="pt-4 border-t border-line text-[11px] text-ink-muted">
                Approved: the partner's store has been created. To stop it, suspend the store from Partners.
              </p>
            )}
            {canApprove && selectedApp.status !== 'APPROVED' && !(neverSubmitted && selectedApp.status === 'REJECTED') && (
              <div className="pt-4 border-t border-line flex flex-wrap items-center justify-end gap-2.5">
                {!neverSubmitted && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={deciding !== null}
                    isLoading={deciding === 'CHANGES_REQUESTED'}
                    onClick={() => void handleDecision('CHANGES_REQUESTED')}
                  >
                    Request Changes
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={deciding !== null}
                  isLoading={deciding === 'REJECTED'}
                  onClick={() => void handleDecision('REJECTED')}
                >
                  {neverSubmitted ? 'Reject registration' : 'Reject KYC'}
                </Button>
                {selectedApp.status === 'PENDING_REVIEW' && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={deciding !== null}
                    isLoading={deciding === 'APPROVED'}
                    onClick={() => void handleDecision('APPROVED')}
                    leftIcon={<Check className="w-3.5 h-3.5" />}
                  >
                    Approve & Open Store (paused)
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <DocumentPreviewModal
        isOpen={previewDocModalOpen}
        onClose={() => setPreviewDocModalOpen(false)}
        application={selectedApp}
        initialDocType={previewInitialDoc}
        requiredDocs={selectedApp ? getRequiredDocs(selectedApp) : undefined}
        onToggleVerified={canApprove ? toggleApplicationDocVerified : undefined}
        onReject={canApprove ? rejectApplicationDoc : undefined}
        getDocumentLink={getApplicationDocumentLink}
      />
    </div>
  );
};
