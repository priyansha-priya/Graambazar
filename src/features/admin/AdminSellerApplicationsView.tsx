/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CheckCircle,
  CheckCircle2,
  ChevronRight,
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
import { useCatalogMasters } from './queries/useCatalogMasters';
import { useAdminApplications } from './queries/useAdminPartners';
import { SellerApplication, ApplicationStatus, KycDocCode } from '../../types/admin';
import { Button } from '../../components/ui/Button';
import { Badge, BadgeVariant } from '../../components/ui/Badge';
import { Pagination } from '../../components/data-display/Pagination';
import { PageHeader } from '../../components/layout/PageHeader';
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

// DESIGN status colours: waiting on someone = warning, not started = neutral, rejected = error.
const APPLICATION_STATUS_VARIANT: Record<ApplicationStatus, BadgeVariant> = {
  DRAFT: 'neutral',
  PENDING_REVIEW: 'warning',
  CHANGES_REQUESTED: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
};
const statusVariant = (status: ApplicationStatus) => APPLICATION_STATUS_VARIANT[status];

const PAGE_SIZE = 25;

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
    lastApiError,
    hasPermission,
  } = useAdmin();
  const { verticalConfigs } = useCatalogMasters();
  const { applications, reviewApplication, refreshApplications, toggleApplicationDocVerified, rejectApplicationDoc, getApplicationDocumentLink, saveApplicationAssistNotes } = useAdminApplications();

  const canApprove = hasPermission('APPLICATIONS', 'approve');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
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
  // The server approves only when every required document is checked (409 DOCUMENTS_NOT_VERIFIED).
  const docsLeft = selectedApp ? getRequiredDocs(selectedApp).filter((d) => !selectedApp.verifiedDocs?.[d]).length : 0;
  const docRejected = Boolean(
    selectedApp?.documents?.some((d) => d.status === 'REJECTED' && (getRequiredDocs(selectedApp) as string[]).includes(d.docCode)),
  );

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

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedApps = filteredApps.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const statusCounts = applications.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const openApp = (app: SellerApplication) => {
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
  };

  const docProgress = (app: SellerApplication) => {
    const reqDocs = getRequiredDocs(app);
    const verified = reqDocs.filter((d) => app.verifiedDocs?.[d]).length;
    return { verified, total: reqDocs.length, pct: Math.round((verified / Math.max(1, reqDocs.length)) * 100) };
  };

  // Verified documents are progress, so the bar is success-coloured (never error).
  const progressBar = (pct: number) => (
    <span className="block w-24 h-1.5 bg-line rounded-full mt-1 overflow-hidden" aria-hidden="true">
      <span className="block h-full bg-success-fill rounded-full" style={{ width: `${pct}%` }} />
    </span>
  );

  const showDecisions =
    Boolean(selectedApp) &&
    canApprove &&
    selectedApp?.status !== 'APPROVED' &&
    !(neverSubmitted && selectedApp?.status === 'REJECTED');

  return (
    <div className="space-y-5 animate-fade-in text-left">
      <PageHeader
        title="KYC applications"
        description="Partner registrations. Check the documents, then approve or ask for changes."
        badge={
          (statusCounts.PENDING_REVIEW || 0) > 0 ? (
            <Badge variant="warning" size="sm" dot>
              {statusCounts.PENDING_REVIEW} waiting for review
            </Badge>
          ) : undefined
        }
      />

      {feedbackMsg && (
        <div
          role="status"
          className="px-4 py-3 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center gap-2"
        >
          <CheckCircle className="w-4 h-4 text-success shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      <div className="bg-card rounded-2xl border border-line shadow-xs">
        <div className="p-4 space-y-3 border-b border-line">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search applications"
                placeholder="Business, applicant, phone, city or pincode…"
                className="w-full h-10 pl-10 pr-4 bg-page border border-line rounded-xl text-base sm:text-xs text-ink outline-none focus:border-brand focus:bg-card"
              />
            </div>
            <select
              aria-label="Filter by vertical"
              value={verticalFilter}
              onChange={(e) => {
                setVerticalFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 px-3 bg-page border border-line rounded-xl text-xs font-semibold text-ink outline-none focus:border-brand cursor-pointer sm:w-52"
            >
              <option value="ALL">All verticals</option>
              {verticalConfigs.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status tabs wrap inside the card instead of running off it */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {(['ALL', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'DRAFT', 'APPROVED', 'REJECTED'] as const).map((status) => {
              const isSelected = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setStatusFilter(status);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 min-h-9 pointer-coarse:min-h-11 px-3 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                    isSelected
                      ? 'bg-brand-soft text-brand-ink border-brand'
                      : 'bg-page text-ink-muted border-line hover:bg-surface-muted'
                  }`}
                >
                  {status === 'ALL' ? 'All' : STATUS_LABELS[status]}
                  <span className="tabular-nums font-bold">
                    {status === 'ALL' ? applications.length : statusCounts[status] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<UserCheck className="w-7 h-7" />}
              title={applications.length === 0 ? 'No applications yet' : 'No applications match'}
              description={
                applications.length === 0
                  ? 'Partner registrations appear here when someone starts one.'
                  : 'Try another search, status or vertical.'
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-3 px-4">Business</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Vertical</th>
                    <th className="py-3 px-3">Documents</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-1 pr-3">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pagedApps.map((app) => {
                    const p = docProgress(app);
                    const verts = app.supportedVerticals?.length ? app.supportedVerticals : [app.vertical];
                    return (
                      <tr key={app.id} onClick={() => openApp(app)} className="hover:bg-page transition-colors cursor-pointer group">
                        <td className="py-2.5 px-4 max-w-[260px]">
                          <p className="font-bold text-ink truncate group-hover:text-brand-ink transition-colors" title={app.businessName}>
                            {app.businessName}
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            {app.applicantName} · <span className="tabular-nums">{app.phone}</span>
                          </p>
                        </td>
                        <td className="py-2.5 px-3 max-w-[160px]">
                          <p className="font-semibold text-ink truncate">{app.city || app.villageName}</p>
                          <p className="text-xs text-ink-muted tabular-nums">{app.pincode ?? app.villageId}</p>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {verts.map((v) => (
                              <VerticalBadge key={v} vertical={v} />
                            ))}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-semibold text-ink tabular-nums">
                            {p.verified} of {p.total} verified
                          </span>
                          {progressBar(p.pct)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <Badge variant={statusVariant(app.status)} size="sm" dot>
                            {STATUS_LABELS[app.status]}
                          </Badge>
                          {app.status === 'DRAFT' && app.progress && (
                            <span className="text-xs text-ink-muted mt-1 block">{app.progress.percent}% set up</span>
                          )}
                        </td>
                        <td className="py-2.5 pl-1 pr-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openApp(app);
                            }}
                            aria-label={`Review ${app.businessName}`}
                            title="Review application"
                            className="inline-flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden divide-y divide-line">
              {pagedApps.map((app) => {
                const p = docProgress(app);
                return (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => openApp(app)}
                      className="w-full p-4 text-left space-y-2 cursor-pointer active:bg-page"
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-ink [overflow-wrap:anywhere]">{app.businessName}</span>
                          <span className="block text-xs text-ink-muted truncate">
                            {app.applicantName} · {app.city || app.villageName} {app.pincode ?? app.villageId}
                          </span>
                        </span>
                        <span className="shrink-0">
                          <Badge variant={statusVariant(app.status)} size="sm" dot>
                            {STATUS_LABELS[app.status]}
                          </Badge>
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-ink-muted tabular-nums">
                          {p.verified} of {p.total} documents verified
                          {progressBar(p.pct)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-brand-ink">
                          Review <ChevronRight className="w-4 h-4" />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <Pagination
              inCard
              currentPage={safePage}
              totalPages={totalPages}
              totalRecords={filteredApps.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {/* KYC Inspection Drawer */}
      <Drawer
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        title={selectedApp ? selectedApp.businessName : 'KYC review'}
        subtitle={
          selectedApp
            ? `${selectedApp.referenceCode ?? selectedApp.id} · ${STATUS_LABELS[selectedApp.status]}`
            : undefined
        }
        width="max-w-lg"
        footer={
          selectedApp && showDecisions ? (
            <>
              {selectedApp.status === 'PENDING_REVIEW' && (
                <p className="w-full text-xs text-ink-muted text-right">
                  {docRejected
                    ? 'A document was rejected. Ask for changes or reject to continue.'
                    : docsLeft > 0
                      ? `Check ${docsLeft} more document${docsLeft === 1 ? '' : 's'} to approve.`
                      : 'Approving opens the store paused.'}
                </p>
              )}
              {!neverSubmitted && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={deciding !== null}
                  isLoading={deciding === 'CHANGES_REQUESTED'}
                  onClick={() => void handleDecision('CHANGES_REQUESTED')}
                >
                  Request changes
                </Button>
              )}
              <Button
                variant="destructive"
                size="sm"
                disabled={deciding !== null}
                isLoading={deciding === 'REJECTED'}
                onClick={() => void handleDecision('REJECTED')}
              >
                {neverSubmitted ? 'Reject registration' : 'Reject'}
              </Button>
              {selectedApp.status === 'PENDING_REVIEW' && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={deciding !== null || docsLeft > 0}
                  isLoading={deciding === 'APPROVED'}
                  onClick={() => void handleDecision('APPROVED')}
                  leftIcon={<Check className="w-3.5 h-3.5" />}
                >
                  Approve
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {selectedApp && (
          <div className="space-y-6 text-left">
            <div className="p-4 bg-page rounded-xl border border-line flex items-center justify-between">
              <div>
                <p className="text-xs text-ink-muted">Application ID</p>
                <p className="text-sm font-mono font-bold text-ink">{selectedApp.referenceCode ?? selectedApp.id}</p>
                {selectedApp.previousApplicationId && (
                  <p className="text-xs text-ink-muted mt-0.5">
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
                {refreshingApp && <span className="text-xs text-ink-muted">Updating…</span>}
              </div>
            </div>

            {selectedApp.status === 'DRAFT' && (
              <div className="space-y-3 p-4 bg-info-soft rounded-xl border border-line">
                <div>
                  <p className="text-xs font-bold text-ink">Not sent for review yet</p>
                  <p className="text-xs text-ink-muted">
                    The partner started registering and has not finished. Call them on {selectedApp.phone} to help.
                  </p>
                </div>
                {selectedApp.progress && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-ink">Setup checklist · {selectedApp.progress.percent}% done</p>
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
                  <label htmlFor="assist-notes" className="text-xs font-bold text-ink block">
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
                    {assistState === 'saved' && <span className="text-xs text-success font-semibold">Saved</span>}
                    {assistState === 'error' && (
                      <span className="text-xs text-error font-semibold" role="alert">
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
                <span className="text-xs text-brand-ink font-bold">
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
                          <p className="text-xs text-ink-muted">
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
              <label htmlFor="review-notes" className="text-xs font-bold text-ink block">
                Review notes (needed to reject or ask for changes)
              </label>
              {selectedApp.reviewNotes && (
                <p className="text-xs text-ink-muted">
                  Last note
                  {selectedApp.reviewedAt ? ` (${new Date(selectedApp.reviewedAt).toLocaleDateString('en-IN')})` : ''}:{' '}
                  {selectedApp.reviewNotes}
                </p>
              )}
              {reviewError && (
                <div role="alert" className="p-2.5 bg-error-soft text-error-ink text-xs font-semibold rounded-xl">
                  {reviewError}
                </div>
              )}
              <textarea
                id="review-notes"
                value={reviewNotes}
                onChange={(e) => {
                  setReviewNotes(e.target.value);
                  setReviewError('');
                }}
                rows={3}
                placeholder="What should the partner fix, or why is it rejected?"
                className="w-full p-3 text-base sm:text-xs bg-page border border-line rounded-xl outline-none focus:border-brand"
              />
            </div>

            {/* Never sent for review (a draft, or a rejected draft): the server only allows rejecting it.
                Approved: the store is open, so the decision can't change (suspend the store instead). */}
            {selectedApp.status === 'APPROVED' && (
              <p className="text-xs text-ink-muted">
                Approved: the partner's store has been created. To stop it, suspend the store from Partners.
              </p>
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
