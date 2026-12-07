/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../../../utils/scrollLock';
import {
  AlertTriangle,
  Building,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MasterSellerRecord,
  SellerDocumentStatus,
  SellerKycDocumentRecord,
} from '../../../../types/admin';
import { Modal } from '../../../../components/ui/Modal';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { DOC_STATUS_META } from './seller360Helpers';

/* ============================================================================
 * 1. SELLER GOVERNANCE ACTION MODAL (Approve, Reject, Request KYC Changes,
 *    Activate, Deactivate, Suspend, Unsuspend)
 * ========================================================================== */

export type SellerGovernanceActionType =
  | 'APPROVE'
  | 'REJECT'
  | 'REQUEST_KYC_CHANGES'
  | 'ACTIVATE'
  | 'DEACTIVATE'
  | 'SUSPEND'
  | 'UNSUSPEND';

const ACTION_CONFIG: Record<
  SellerGovernanceActionType,
  {
    title: string;
    confirmLabel: string;
    buttonVariant: 'primary' | 'destructive' | 'secondary';
    requireReason: boolean;
    bannerTone: 'info' | 'warning' | 'danger' | 'success';
    description: (seller: MasterSellerRecord) => string;
    presets: string[];
    placeholder: string;
  }
> = {
  APPROVE: {
    title: 'Approve Partner Account',
    confirmLabel: 'Confirm Partner Approval',
    buttonVariant: 'primary',
    requireReason: false,
    bannerTone: 'success',
    description: (s) =>
      `Approving ${s.name} marks KYC as verified and qualifies the store to go live on Tazgo.`,
    presets: ['All KYC documents verified and field check passed', 'Approved for initial service-area launch'],
    placeholder: 'Optional approval remarks for the partner audit trail...',
  },
  REJECT: {
    title: 'Reject Partner Application',
    confirmLabel: 'Confirm Rejection',
    buttonVariant: 'destructive',
    requireReason: true,
    bannerTone: 'danger',
    description: (s) =>
      `Rejecting ${s.name} prevents the merchant from listing products or accepting orders. A documented compliance reason is mandatory.`,
    presets: [
      'PAN or Aadhaar identity mismatch with proprietor details',
      'Expired or invalid FSSAI / Trade license',
      'Shop location outside currently serviceable area',
      'Duplicate partner registration detected',
    ],
    placeholder: 'Enter mandatory rejection reason...',
  },
  REQUEST_KYC_CHANGES: {
    title: 'Request KYC Document Changes',
    confirmLabel: 'Send KYC Change Request',
    buttonVariant: 'primary',
    requireReason: true,
    bannerTone: 'warning',
    description: (s) =>
      `Notifies ${s.name} to re-upload or clarify pending KYC documents before activation.`,
    presets: [
      'Uploaded GST / Trade license scan is blurry or cropped',
      'FSSAI certificate expiry date not clearly visible',
      'Storefront photo must clearly show shop signage',
      'Bank cancelled cheque / IFSC verification required',
    ],
    placeholder: 'Specify exact document corrections needed...',
  },
  ACTIVATE: {
    title: 'Activate Partner Storefront',
    confirmLabel: 'Activate Store',
    buttonVariant: 'primary',
    requireReason: false,
    bannerTone: 'success',
    description: (s) =>
      `Makes ${s.name} visible to customers across ${s.serviceableVillageIds?.length || 1} serviceable pincode(s).`,
    presets: ['KYC compliance verified — ready for live orders', 'Reactivated upon merchant confirmation'],
    placeholder: 'Optional activation note...',
  },
  DEACTIVATE: {
    title: 'Deactivate Partner Storefront',
    confirmLabel: 'Deactivate Store',
    buttonVariant: 'secondary',
    requireReason: true,
    bannerTone: 'warning',
    description: (s) =>
      `Temporarily sets ${s.name} to Inactive, pausing new incoming customer orders while keeping historical data intact.`,
    presets: [
      'Temporary shop closure requested by partner',
      'Pending updated trade / FSSAI license renewal',
      'Seasonal inventory restock pause',
    ],
    placeholder: 'Enter reason for deactivating storefront...',
  },
  SUSPEND: {
    title: 'Suspend Partner Storefront',
    confirmLabel: 'Confirm Suspension',
    buttonVariant: 'destructive',
    requireReason: true,
    bannerTone: 'danger',
    description: (s) =>
      `Immediately suspends ${s.name}, hides all listings from customer search, and logs an immutable compliance audit entry.`,
    presets: [
      'Repeated partner-initiated order cancellations',
      'Unresolved food safety / packaging quality complaints',
      'Expired compliance license not renewed after reminder',
      'Policy violation / pricing discrepancy reported',
    ],
    placeholder: 'Mandatory administrative reason & compliance notes...',
  },
  UNSUSPEND: {
    title: 'Unsuspend & Reactivate Partner',
    confirmLabel: 'Confirm Unsuspend',
    buttonVariant: 'primary',
    requireReason: true,
    bannerTone: 'info',
    description: (s) =>
      `Lifts the active suspension on ${s.name} and restores the storefront to Active status.`,
    presets: [
      'Compliance issue resolved and re-verified by field ops',
      'Renewed license verified and SLA warning acknowledged',
      'Disputes settled and merchant reinstated',
    ],
    placeholder: 'Document resolution summary before lifting suspension...',
  },
};

export interface SellerGovernanceModalProps {
  seller: MasterSellerRecord | null;
  action: SellerGovernanceActionType | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (sellerId: string, action: SellerGovernanceActionType, reason: string) => void;
}

export const SellerGovernanceModal: React.FC<SellerGovernanceModalProps> = ({
  seller,
  action,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setErrorMsg('');
    }
  }, [isOpen, seller?.id, action]);

  if (!seller || !action) return null;

  const cfg = ACTION_CONFIG[action];

  const bannerClasses =
    cfg.bannerTone === 'danger'
      ? 'bg-error-soft border-error-line text-error-ink'
      : cfg.bannerTone === 'warning'
      ? 'bg-warning-soft/60 border-warning-line text-warning-ink'
      : cfg.bannerTone === 'success'
      ? 'bg-success-soft border-success-line text-success-ink'
      : 'bg-info-soft border-info-line text-info-ink';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cfg.requireReason && !reason.trim()) {
      setErrorMsg('Please provide a clear administrative reason before continuing.');
      return;
    }
    onConfirm(seller.id, action, reason.trim());
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={cfg.title}
      description={`${seller.name} (${seller.id}) • ${seller.villageName}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left text-xs">
        <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${bannerClasses}`}>
          {cfg.bannerTone === 'danger' ? (
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          ) : cfg.bannerTone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <p className="leading-relaxed">{cfg.description(seller)}</p>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-error-soft border border-error-line text-error font-semibold">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2">
          <label className="block font-bold text-ink">
            {cfg.requireReason ? 'Mandatory Reason & Compliance Remarks *' : 'Administrative Remarks (Optional)'}
          </label>
          {cfg.presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {cfg.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setErrorMsg('');
                  }}
                  className="text-xs px-2.5 py-1 rounded-full bg-page border border-line text-ink-muted hover:border-brand hover:text-brand-ink transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          )}
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setErrorMsg('');
            }}
            placeholder={cfg.placeholder}
            className="w-full p-3 text-xs bg-page border border-line rounded-xl outline-none focus:border-brand focus:bg-card"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button variant="secondary" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={cfg.buttonVariant} size="sm" type="submit">
            {cfg.confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/* ============================================================================
 * 2. DOCUMENT VERIFICATION ACTION MODAL (Approve / Reject / Request Changes)
 * ========================================================================== */

export interface DocumentReviewModalProps {
  sellerName: string;
  document: SellerKycDocumentRecord | null;
  targetStatus: Extract<SellerDocumentStatus, 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED'> | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (docId: string, status: SellerDocumentStatus, note: string) => void;
}

export const DocumentReviewModal: React.FC<DocumentReviewModalProps> = ({
  sellerName,
  document,
  targetStatus,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNote('');
      setErrorMsg('');
    }
  }, [isOpen, document?.id, targetStatus]);

  if (!document || !targetStatus) return null;

  const isApprove = targetStatus === 'APPROVED';
  const isReject = targetStatus === 'REJECTED';

  const handleConfirm = () => {
    if (!isApprove && !note.trim()) {
      setErrorMsg('Please provide a specific reason so the partner knows what to fix.');
      return;
    }
    onConfirm(document.id, targetStatus, note.trim());
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isApprove
          ? `Approve ${document.label}`
          : isReject
          ? `Reject ${document.label}`
          : `Request Changes: ${document.label}`
      }
      description={`${sellerName} • Ref ${document.documentNumberMasked}`}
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
            leftIcon={
              isReject ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />
            }
          >
            {isApprove ? 'Confirm Approval' : isReject ? 'Confirm Rejection' : 'Request Re-upload'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-left text-xs">
        <div className="p-3 bg-page border border-line rounded-xl space-y-1">
          <p className="font-bold text-ink">{document.label}</p>
          <p className="font-mono text-xs text-ink-muted">
            File: {document.fileName} • Number: {document.documentNumberMasked}
          </p>
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-error-soft text-error rounded-xl font-semibold">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block font-bold text-ink mb-1.5">
            {isApprove ? 'Verification Note (Optional)' : 'Mandatory Reason / Required Correction *'}
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setErrorMsg('');
            }}
            placeholder={
              isApprove
                ? 'e.g., Matched certificate number with official registry.'
                : 'e.g., Expiry date is cut off or details do not match owner name.'
            }
            className="w-full p-3 text-xs bg-page border border-line rounded-xl outline-none focus:border-brand focus:bg-card"
          />
        </div>
      </div>
    </Modal>
  );
};

/* ============================================================================
 * 3. SELLER 360 KYC DOCUMENT LIGHTBOX PREVIEW MODAL
 * ========================================================================== */

export interface SellerKycDocPreviewModalProps {
  seller: MasterSellerRecord;
  document: SellerKycDocumentRecord | null;
  isOpen: boolean;
  onClose: () => void;
  canApprove: boolean;
  onRequestDocAction: (
    doc: SellerKycDocumentRecord,
    targetStatus: Extract<SellerDocumentStatus, 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED'>
  ) => void;
}

export const SellerKycDocPreviewModal: React.FC<SellerKycDocPreviewModalProps> = ({
  seller,
  document,
  isOpen,
  onClose,
  canApprove,
  onRequestDocAction,
}) => {
  const [zoomLevel, setZoomLevel] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setZoomLevel(100);
    setRotation(0);
    setCopied(false);
  }, [document?.id, isOpen]);

  useEffect(() => {
    if (!isOpen || !document) return;
    return lockBodyScroll();
  }, [isOpen, document]);

  if (!isOpen || !document) return null;

  const statusMeta = DOC_STATUS_META[document.status];

  const handleCopy = () => {
    navigator.clipboard?.writeText(document.documentNumberMasked);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const previewMarkup = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-overlay backdrop-blur-xs overflow-hidden text-left"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-card w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] rounded-2xl shadow-lg flex flex-col overflow-hidden border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="shrink-0 bg-inverse text-on-inverse px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-on-accent" />
            </div>
            <div>
              <h3 className="text-sm font-bold">{document.label}</h3>
              <p className="text-xs text-on-inverse/70">
                {seller.name} • {document.fileName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 inline-flex items-center justify-center rounded-xl text-on-inverse/70 hover:text-on-inverse hover:bg-on-inverse/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zoom / Rotate Toolbar */}
        <div className="shrink-0 bg-page px-5 py-2.5 border-b border-line flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Badge variant={statusMeta.variant} size="sm" dot>
              {statusMeta.label}
            </Badge>
            <span className="font-mono font-bold text-ink">{document.documentNumberMasked}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 text-ink-muted hover:text-brand-ink cursor-pointer"
              title="Copy masked reference"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="flex items-center gap-1 bg-card border border-line px-2 py-1 rounded-xl">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(60, z - 20))}
              className="p-1 rounded hover:bg-surface-muted cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4 text-ink-muted" />
            </button>
            <span className="font-mono font-bold min-w-[40px] text-center">{zoomLevel}%</span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(180, z + 20))}
              className="p-1 rounded hover:bg-surface-muted cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4 text-ink-muted" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-1 rounded hover:bg-surface-muted cursor-pointer"
              title="Rotate"
            >
              <RotateCw className="w-4 h-4 text-ink-muted" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomLevel(100);
                setRotation(0);
              }}
              className="p-1 rounded hover:bg-surface-muted cursor-pointer"
              title="Reset"
            >
              <RefreshCw className="w-3.5 h-3.5 text-ink-muted" />
            </button>
          </div>
        </div>

        {/* Simulated Document Canvas */}
        <div className="flex-1 min-h-0 bg-line/80 overflow-auto overscroll-contain modal-scroll p-6 flex">
          <div
            style={{
              transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
              transition: 'transform 0.15s ease-out',
            }}
            className="m-auto origin-center bg-card w-full max-w-lg rounded-xl border border-line-strong shadow-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                {document.code === 'STORE_PHOTO' ? (
                  <Building className="w-5 h-5 text-brand-ink" />
                ) : document.code === 'PAN' ? (
                  <CreditCard className="w-5 h-5 text-info" />
                ) : (
                  <FileText className="w-5 h-5 text-brand-ink" />
                )}
                <span className="font-black text-sm text-ink">{document.label}</span>
              </div>
              <Badge variant="neutral" size="sm">
                {document.code}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-page border border-line">
                <p className="text-xs uppercase text-ink-muted">Masked Number</p>
                <p className="font-mono font-black text-sm text-ink mt-0.5">
                  {document.documentNumberMasked}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-page border border-line">
                <p className="text-xs uppercase text-ink-muted">File Name</p>
                <p className="font-mono text-xs font-semibold text-ink mt-0.5 truncate">
                  {document.fileName}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-page border border-line">
                <p className="text-xs uppercase text-ink-muted">Business / Proprietor</p>
                <p className="font-bold text-ink mt-0.5">{seller.name}</p>
                <p className="text-xs text-ink-muted">{seller.ownerName}</p>
              </div>
              <div className="p-3 rounded-xl bg-page border border-line">
                <p className="text-xs uppercase text-ink-muted">Registered Location</p>
                <p className="font-bold text-ink mt-0.5">{seller.villageName} · {seller.pinCode}</p>
                <p className="text-xs text-ink-muted">
                  {seller.district || 'Unnao'}, {seller.state || 'UP'} {seller.pinCode || ''}
                </p>
              </div>
            </div>

            {document.rejectionReason && (
              <div className="p-3 rounded-xl bg-error-soft border border-error-line text-xs text-error-ink">
                <strong>Compliance Flag:</strong> {document.rejectionReason}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 bg-card px-5 py-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {canApprove && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onRequestDocAction(document, 'APPROVED');
                  }}
                >
                  Approve Document
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onRequestDocAction(document, 'CHANGES_REQUESTED');
                  }}
                >
                  Request Changes
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onRequestDocAction(document, 'REJECTED');
                  }}
                >
                  Reject
                </Button>
              </>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );

  if (typeof window === 'undefined') return previewMarkup;
  return createPortal(previewMarkup, window.document.body);
};
