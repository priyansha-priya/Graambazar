/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../../utils/scrollLock';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  CreditCard,
  Building,
  Copy,
  Check,
  Sprout,
  Briefcase,
  ExternalLink,
  Loader2,
  XCircle,
} from 'lucide-react';
import { KycDocCode, SellerApplication } from '../../../types/admin';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

export type KycDocType = KycDocCode;

type DocumentLink = { url: string; expiresAt: string; fileName: string };

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: SellerApplication | null;
  initialDocType?: KycDocType;
  requiredDocs?: KycDocCode[];
  onToggleVerified?: (applicationId: string, docCode: KycDocCode) => Promise<{ success: boolean; message: string }>;
  /** Rejects the document with a reason the partner sees; absent without the approve permission. */
  onReject?: (applicationId: string, docCode: KycDocCode, reason: string) => Promise<{ success: boolean; message: string }>;
  /** Fetches a fresh 5-minute link to the stored file; it is never kept beyond this view. */
  getDocumentLink: (applicationId: string, docCode: KycDocCode) => Promise<DocumentLink | { error: string; code?: string }>;
}

const isPdf = (fileName: string, url: string) => /\.pdf($|\?)/i.test(fileName) || /\.pdf($|\?)/i.test(url);

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  application,
  initialDocType = 'AADHAAR',
  requiredDocs,
  onToggleVerified,
  onReject,
  getDocumentLink,
}) => {
  const [activeDoc, setActiveDoc] = useState<KycDocType>(initialDocType);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [file, setFile] = useState<
    { state: 'idle' } | { state: 'loading' } | { state: 'ready'; link: DocumentLink } | { state: 'error'; message: string }
  >({ state: 'idle' });
  const [reloadKey, setReloadKey] = useState(0);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);
  /** The reason box is open (null = closed) and its text. */
  const [rejectReason, setRejectReason] = useState<string | null>(null);

  useEffect(() => {
    setActiveDoc(initialDocType);
    setZoomLevel(100);
    setRotation(0);
    setRejectReason(null);
  }, [initialDocType, application?.id, isOpen]);

  useEffect(() => {
    if (!isOpen || !application) return;
    return lockBodyScroll();
  }, [isOpen, application]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const docTabs = useMemo(() => {
    if (!application) return [];
    const codes: KycDocCode[] = requiredDocs?.length
      ? requiredDocs
      : application.vertical === 'FOOD'
      ? ['FSSAI', 'AADHAAR', 'PAN', 'STORE_PHOTO']
      : ['AADHAAR', 'PAN', 'STORE_PHOTO'];

    const map: Record<KycDocCode, { label: string; icon: React.ReactNode; docNumber: string | null }> = {
      FSSAI: { label: 'FSSAI License', icon: <ShieldCheck className="w-4 h-4" />, docNumber: application.fssaiNumber || null },
      AGRI_LICENSE: { label: 'Agri Input License', icon: <Sprout className="w-4 h-4" />, docNumber: application.agriLicenseNumber || null },
      GST_TRADE: { label: 'GST / Trade License', icon: <Briefcase className="w-4 h-4" />, docNumber: application.gstOrTradeNumber || null },
      AADHAAR: { label: 'Aadhaar (masked)', icon: <FileText className="w-4 h-4" />, docNumber: application.aadhaarMasked || null },
      PAN: { label: 'PAN Card', icon: <CreditCard className="w-4 h-4" />, docNumber: application.panNumber || null },
      STORE_PHOTO: { label: 'Shop Photo', icon: <Building className="w-4 h-4" />, docNumber: null },
    };

    return codes.map((code) => ({ id: code, ...map[code] }));
  }, [application, requiredDocs]);

  const currentTab = docTabs.find((t) => t.id === activeDoc) || docTabs[0];
  const uploaded = application?.documents?.find((d) => d.docCode === currentTab?.id);
  const applicationId = application?.id;
  const currentId = currentTab?.id;
  const hasFile = Boolean(uploaded?.hasFile);
  const uploadedAt = uploaded?.uploadedAt;

  // A new link every time a document is shown (it only works for a few minutes).
  useEffect(() => {
    setToggleError(null);
    if (!isOpen || !applicationId || !currentId) return;
    if (!hasFile) {
      setFile({ state: 'idle' });
      return;
    }
    let cancelled = false;
    setFile({ state: 'loading' });
    void getDocumentLink(applicationId, currentId).then((result) => {
      if (cancelled) return;
      setFile('error' in result ? { state: 'error', message: result.error } : { state: 'ready', link: result });
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, applicationId, currentId, hasFile, uploadedAt, reloadKey, getDocumentLink]);

  if (!isOpen || !application || !currentTab) return null;

  const isCurrentVerified = Boolean(application.verifiedDocs?.[currentTab.id]);
  const docNumber = currentTab.docNumber;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  /** The link only works for a few minutes: past (or near) its expiry, open a fresh one instead. */
  const openFresh = async (event: React.MouseEvent, link: DocumentLink) => {
    if (Date.now() < Date.parse(link.expiresAt) - 15_000) return;
    event.preventDefault();
    const tab = window.open('about:blank', '_blank');
    const result = await getDocumentLink(application.id, currentTab.id);
    if ('error' in result) {
      tab?.close();
      setFile({ state: 'error', message: result.error });
      return;
    }
    setFile({ state: 'ready', link: result });
    if (tab) {
      tab.opener = null;
      tab.location.href = result.url;
    }
  };

  const showTab = (id: KycDocType) => {
    setActiveDoc(id);
    setZoomLevel(100);
    setRotation(0);
    // A half-typed reason belongs to the document it was opened on.
    setRejectReason(null);
    setToggleError(null);
  };

  /** After a decision, move to the next document; the last one closes the viewer. */
  const goNext = () => {
    const next = docTabs[docTabs.findIndex((t) => t.id === currentTab.id) + 1];
    if (next) showTab(next.id);
    else onClose();
  };

  const handleToggle = async () => {
    if (!onToggleVerified || toggling) return;
    setToggling(true);
    setToggleError(null);
    const res = await onToggleVerified(application.id, currentTab.id);
    setToggling(false);
    if (!res.success) setToggleError(res.message);
    else if (!isCurrentVerified) goNext(); // "Mark Pending" stays on this document
  };

  const handleReject = async () => {
    if (!onReject || toggling || rejectReason === null) return;
    const reason = rejectReason.replace(/\s+/g, ' ').trim();
    if (reason.length < 3) {
      setToggleError('Please say why this document is not accepted.');
      return;
    }
    setToggling(true);
    setToggleError(null);
    const res = await onReject(application.id, currentTab.id, reason);
    setToggling(false);
    if (res.success) goNext();
    else setToggleError(res.message);
  };

  const viewer = (() => {
    if (!uploaded) {
      return <Placeholder title="Not uploaded yet" text="The partner has not uploaded this document." />;
    }
    if (!uploaded.hasFile) {
      return <Placeholder title="No stored file" text="This is an older record without an uploaded file." />;
    }
    if (file.state === 'loading' || file.state === 'idle') {
      return (
        <div className="m-auto flex items-center gap-2 text-sm text-ink-muted" role="status">
          <Loader2 className="w-4 h-4 animate-spin" /> Opening the document…
        </div>
      );
    }
    if (file.state === 'error') {
      return (
        <div className="m-auto text-center space-y-3">
          <p className="text-sm text-error" role="alert">
            {file.message}
          </p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </Button>
        </div>
      );
    }
    const { link } = file;
    if (isPdf(link.fileName, link.url)) {
      return (
        <iframe
          key={link.url}
          src={link.url}
          title={`${currentTab.label} (PDF)`}
          className="w-full h-full min-h-[60vh] bg-card rounded-xl border border-line-strong"
        />
      );
    }
    return (
      <div
        style={{ transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`, transition: 'transform 0.15s ease-out' }}
        className="m-auto origin-center"
      >
        <img
          src={link.url}
          alt={currentTab.label}
          className="max-w-full max-h-[70vh] rounded-xl shadow-lg bg-card"
          onError={() => setFile({ state: 'error', message: 'The document could not be shown. The link may have expired.' })}
        />
      </div>
    );
  })();

  const location = [application.city || application.villageName, application.pincode ?? application.villageId]
    .filter(Boolean)
    .join(' · ');

  const modalMarkup = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-overlay backdrop-blur-xs overflow-hidden text-left"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-card w-full max-w-5xl h-[100dvh] sm:h-[min(92dvh,850px)] sm:max-h-[calc(100dvh-1.5rem)] sm:rounded-2xl shadow-lg flex flex-col overflow-hidden sm:border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="shrink-0 bg-page text-ink px-4 sm:px-5 py-3 flex items-center justify-between gap-2 border-b border-line">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-ink truncate">KYC documents: {application.businessName}</h3>
                <Badge variant="primary" size="sm">
                  {application.vertical}
                </Badge>
              </div>
              <p className="text-xs text-ink-muted truncate">
                Applicant: {application.applicantName} • {location}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-line transition-colors cursor-pointer"
            title="Close (Esc)"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection Row & Controls */}
        <div className="shrink-0 bg-page px-5 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {docTabs.map((tab) => {
              const isSelected = currentTab.id === tab.id;
              const isVerified = Boolean(application.verifiedDocs?.[tab.id]);
              return (
                <button
                  key={tab.id}
                  onClick={() => showTab(tab.id)}
                  className={`shrink-0 min-h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-brand-soft text-brand-ink border border-brand'
                      : 'bg-card text-ink-muted border border-line hover:bg-surface-muted'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${isVerified ? 'bg-success-fill' : 'bg-warning-fill'}`}
                    title={isVerified ? 'Verified' : 'Pending'}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 bg-card border border-line px-2 py-1 rounded-xl shadow-2xs">
            <button
              onClick={() => setZoomLevel((p) => Math.max(p - 20, 60))}
              className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold text-ink min-w-[42px] text-center">{zoomLevel}%</span>
            <button
              onClick={() => setZoomLevel((p) => Math.min(p + 20, 200))}
              className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-line mx-1" />
            <button
              onClick={() => setRotation((p) => (p + 90) % 360)}
              className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              title="Rotate 90 degrees"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setZoomLevel(100);
                setRotation(0);
              }}
              className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              title="Reset view"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Document Viewing Canvas */}
        <div className="flex-1 min-h-0 bg-line/80 overflow-auto overscroll-contain modal-scroll p-4 sm:p-8 flex relative">
          {viewer}
        </div>

        {/* Bottom Actions */}
        <div className="shrink-0 bg-card px-5 py-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <span className="text-ink-muted">Number on record:</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-mono font-bold text-ink">{docNumber ?? '—'}</span>
                {docNumber && (
                  <button
                    onClick={() => handleCopy(docNumber, currentTab.id)}
                    className="p-1 text-ink-muted hover:text-brand-ink cursor-pointer"
                    title="Copy number"
                  >
                    {copiedId === currentTab.id ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            <div className="h-6 w-px bg-line" />

            <div>
              <span className="text-ink-muted">Verification Status:</span>
              <div className="mt-0.5">
                {isCurrentVerified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-success bg-success-soft px-2 py-0.5 rounded-full border border-success-line">
                    <CheckCircle2 className="w-3 h-3 text-success" /> Verified & Saved
                  </span>
                ) : uploaded?.status === 'REJECTED' ? (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold text-error bg-error-soft px-2 py-0.5 rounded-full border border-error"
                    title={uploaded.rejectionReason}
                  >
                    <XCircle className="w-3 h-3" /> Not accepted{uploaded.rejectionReason ? `: ${uploaded.rejectionReason}` : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-warning bg-warning-soft px-2 py-0.5 rounded-full border border-warning-line">
                    <AlertTriangle className="w-3 h-3 text-accent-ink" /> Pending Verification
                  </span>
                )}
              </div>
            </div>
            {rejectReason !== null && (
              <div className="w-full space-y-1.5 transition-[opacity,transform] duration-150 ease-[var(--tz-ease-out)] starting:opacity-0 starting:-translate-y-1 motion-reduce:transition-none">
                <label htmlFor="doc-reject-reason" className="text-xs font-bold text-ink">
                  Why is it not accepted? The partner sees this.
                </label>
                <textarea
                  id="doc-reject-reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value.slice(0, 300))}
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. The photo is blurred; please upload a clear copy."
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button variant="destructive" size="sm" isLoading={toggling} disabled={toggling} onClick={() => void handleReject()}>
                    Reject document
                  </Button>
                  <Button variant="ghost" size="sm" disabled={toggling} onClick={() => setRejectReason(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            {toggleError && (
              <p className="text-xs text-error font-semibold w-full" role="alert">
                {toggleError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {file.state === 'ready' && (
              <a
                href={file.link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => void openFresh(e, file.link)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline px-2"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open in new tab
              </a>
            )}
            {onToggleVerified && uploaded && rejectReason === null && (
              <Button
                variant={isCurrentVerified ? 'secondary' : 'primary'}
                size="sm"
                isLoading={toggling}
                disabled={toggling}
                onClick={() => void handleToggle()}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {isCurrentVerified ? 'Mark Pending' : 'Verify Document'}
              </Button>
            )}
            {onReject && uploaded && uploaded.status !== 'REJECTED' && rejectReason === null && (
              <Button
                variant="outline"
                size="sm"
                disabled={toggling}
                onClick={() => {
                  setToggleError(null);
                  setRejectReason('');
                }}
                leftIcon={<XCircle className="w-3.5 h-3.5" />}
              >
                Reject
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalMarkup;
  return createPortal(modalMarkup, document.body);
};

const Placeholder: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <div className="m-auto text-center space-y-1 max-w-xs">
    <FileText className="w-10 h-10 mx-auto text-ink-subtle" />
    <p className="text-sm font-bold text-ink">{title}</p>
    <p className="text-xs text-ink-muted">{text}</p>
  </div>
);
