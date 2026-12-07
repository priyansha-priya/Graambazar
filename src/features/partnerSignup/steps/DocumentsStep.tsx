import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import {
  DOCUMENT_TYPES,
  checkDocumentFile,
  removeDocument,
  uploadDocument,
  type PartnerDocCode,
  type PartnerDocument,
} from '../partnerSignupApi';
import { useStepSave, type StepProps } from './stepKit';

const HINTS: Partial<Record<PartnerDocCode, string>> = {
  AADHAAR: 'Upload a masked Aadhaar: the first 8 digits hidden (download it from the UIDAI website).',
  STORE_PHOTO: 'A clear photo of the shop front with its name board.',
  FSSAI: 'Your FSSAI registration or licence certificate.',
  PAN: 'A photo of your PAN card.',
};

const STATUS: Record<string, { label: string; className: string }> = {
  APPROVED: { label: 'Checked', className: 'text-success' },
  REJECTED: { label: 'Not accepted', className: 'text-error' },
  CHANGES_REQUESTED: { label: 'Please upload again', className: 'text-error' },
};

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/** Step "Documents": one row per document this partner must upload (photo or PDF, up to 5 MB). */
export const DocumentsStep: React.FC<StepProps & { uploadAvailable: boolean }> = ({
  application,
  onSaved,
  onApiError,
  uploadAvailable,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<PartnerDocCode | null>(null);
  const [busyDoc, setBusyDoc] = useState<PartnerDocCode | null>(null);
  const [rowError, setRowError] = useState<{ docCode: PartnerDocCode; message: string } | null>(null);
  const { error, setError, run } = useStepSave({ onSaved, onApiError }, 'Could not save your document. Please try again.');

  if (!uploadAvailable) {
    return (
      <p className="text-xs text-ink-muted">
        Document upload is not available yet. Our team will call you to collect your documents.
      </p>
    );
  }

  const byCode = new Map<PartnerDocCode, PartnerDocument>(application.documents.map((d) => [d.docCode, d]));

  const pick = (docCode: PartnerDocCode) => {
    if (busyDoc) return;
    setTarget(docCode);
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.click();
    }
  };

  const act = async (docCode: PartnerDocCode, task: () => Promise<Parameters<StepProps['onSaved']>[0]>) => {
    setBusyDoc(docCode);
    setRowError(null);
    setError(null);
    await run(task);
    setBusyDoc(null);
  };

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const docCode = target;
    if (!file || !docCode) return;
    const problem = checkDocumentFile(file);
    if (problem) {
      setRowError({ docCode, message: problem });
      return;
    }
    void act(docCode, () => uploadDocument(docCode, file));
  };

  return (
    <div className="space-y-2.5">
      <input ref={inputRef} type="file" accept={DOCUMENT_TYPES.join(',')} className="hidden" onChange={handleFile} />
      <p className="text-[11px] text-ink-muted">A clear photo (JPEG, PNG, WebP) or a PDF, up to 5 MB each.</p>
      {application.requiredDocuments.map(({ docCode, label }) => {
        const doc = byCode.get(docCode);
        const status = doc ? STATUS[doc.status] : undefined;
        const busy = busyDoc === docCode;
        return (
          <div key={docCode} className="rounded-xl border border-line bg-page p-3 space-y-2">
            <div className="flex items-start gap-2.5">
              {doc ? (
                doc.status === 'REJECTED' || doc.status === 'CHANGES_REQUESTED' ? (
                  <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                )
              ) : (
                <FileText className="w-4 h-4 text-ink-subtle shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{label}</p>
                {doc ? (
                  <p className="text-[11px] text-ink-muted truncate">
                    Uploaded {formatDate(doc.uploadedAt)}
                    {status && <span className={`font-semibold ${status.className}`}> · {status.label}</span>}
                  </p>
                ) : (
                  HINTS[docCode] && <p className="text-[11px] text-ink-muted">{HINTS[docCode]}</p>
                )}
                {doc?.rejectionReason && <p className="text-[11px] text-error">Reason: {doc.rejectionReason}</p>}
              </div>
            </div>
            {rowError?.docCode === docCode && (
              <p className="text-xs text-error" role="alert">
                {rowError.message}
              </p>
            )}
            {/* A checked document is final: only missing, unchecked or not-accepted ones can change. */}
            {doc?.status !== 'APPROVED' && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={doc ? 'secondary' : 'primary'}
                  className="flex-1"
                  isLoading={busy}
                  disabled={busyDoc !== null}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => pick(docCode)}
                >
                  {doc ? 'Replace' : 'Upload'}
                </Button>
                {doc && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyDoc !== null}
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => void act(docCode, () => removeDocument(docCode))}
                    aria-label={`Remove ${label}`}
                  >
                    Remove
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {error && (
        <p className="text-xs text-error font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
