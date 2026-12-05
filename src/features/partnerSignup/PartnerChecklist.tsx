import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Circle, Send } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  PartnerSignupError,
  submitApplication,
  type MyPartnerApplication,
  type PartnerSignupFeatures,
  type PartnerStepKey,
} from './partnerSignupApi';
import { ShopAddressStep } from './steps/ShopAddressStep';
import { LicencesStep } from './steps/LicencesStep';
import { DocumentsStep } from './steps/DocumentsStep';
import { BankStep } from './steps/BankStep';
import { useStepSave, type StepProps } from './steps/stepKit';

type FormStep = 'SHOP_DETAILS' | 'LICENCES' | 'DOCUMENTS' | 'BANK';
const FORM_STEPS = new Set<PartnerStepKey>(['SHOP_DETAILS', 'LICENCES', 'DOCUMENTS', 'BANK']);
const isFormStep = (key: PartnerStepKey | null): key is FormStep => key !== null && FORM_STEPS.has(key);

const DOC_STATUS: Record<string, string> = {
  APPROVED: 'checked',
  REJECTED: 'not accepted',
  CHANGES_REQUESTED: 'upload again',
};

/** What a finished (or read-only) step holds, in one or two short lines. */
const StepSummary: React.FC<{ step: FormStep; application: MyPartnerApplication }> = ({ step, application }) => {
  const line = (text: string) => <p className="text-[11px] text-ink-muted">{text}</p>;
  if (step === 'SHOP_DETAILS') {
    const s = application.shop;
    const parts = [s.addressLine, s.locality, s.city, s.district, s.state].filter(Boolean);
    return parts.length ? line(`${parts.join(', ')} ${application.pincode}`) : line('Not added yet');
  }
  if (step === 'LICENCES') {
    const l = application.licences;
    const parts = [
      l.fssaiNumber && `FSSAI ${l.fssaiNumber}`,
      l.gstOrTradeNumber && `GST / trade ${l.gstOrTradeNumber}`,
      l.agriLicenseNumber && `Agri ${l.agriLicenseNumber}`,
      l.panMasked && `PAN ${l.panMasked}`,
      l.aadhaarMasked && `Aadhaar ${l.aadhaarMasked}`,
    ].filter(Boolean);
    return parts.length ? line(parts.join(' · ')) : line('Not added yet');
  }
  if (step === 'DOCUMENTS') {
    const docs = application.documents;
    if (!docs.length) return line('Not added yet');
    return line(docs.map((d) => (DOC_STATUS[d.status] ? `${d.label} (${DOC_STATUS[d.status]})` : d.label)).join(' · '));
  }
  const bank = application.bank;
  return bank ? line(`${bank.accountHolder} · account ending ${bank.accountLast4} · ${bank.ifscCode}`) : line('Not added yet');
};

interface PartnerChecklistProps extends Omit<StepProps, 'application'> {
  application: MyPartnerApplication;
  features: PartnerSignupFeatures;
}

/**
 * The setup checklist: a form per step while the application is editable (draft or changes
 * requested), read-only otherwise, and "Send for review" once every step before it is done.
 */
export const PartnerChecklist: React.FC<PartnerChecklistProps> = ({ application, features, onSaved, onApiError }) => {
  const { editable, progress } = application;
  const [openStep, setOpenStep] = useState<FormStep | null>(() =>
    editable && isFormStep(progress.nextStep) ? progress.nextStep : null
  );
  const [missing, setMissing] = useState<Set<PartnerStepKey>>(new Set());
  const submit = useStepSave({ onSaved, onApiError }, 'Unable to send your registration right now.');

  // A different application, or it left / came back to an editable state: start from the next step
  // (not on every save, which would close the step being filled).
  const nextStep = progress.nextStep;
  const [shownFor, setShownFor] = useState(`${application.id}:${editable}`);
  if (shownFor !== `${application.id}:${editable}`) {
    setShownFor(`${application.id}:${editable}`);
    setOpenStep(editable && isFormStep(nextStep) ? nextStep : null);
    setMissing(new Set());
  }

  const handleSaved = (next: MyPartnerApplication) => {
    onSaved(next);
    const done = new Set(next.progress.steps.filter((s) => s.done).map((s) => s.key));
    setMissing((prev) => new Set([...prev].filter((key) => !done.has(key))));
    // The open step is finished: move on to the next unfinished one.
    setOpenStep((current) => {
      if (!current || !done.has(current)) return current;
      return isFormStep(next.progress.nextStep) ? next.progress.nextStep : null;
    });
  };

  // Bring a step opened by a save or by "Send for review" into view (not the one open on arrival).
  const openRef = useRef<HTMLLIElement>(null);
  const scrollOnOpen = useRef(false);
  useEffect(() => {
    if (scrollOnOpen.current && openStep) openRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    scrollOnOpen.current = true;
  }, [openStep]);

  const stepProps: StepProps = { application, onSaved: handleSaved, onApiError };
  const readyToSubmit = progress.steps.filter((s) => s.key !== 'SUBMITTED').every((s) => s.done);

  const handleSubmit = () => {
    void submit
      .run(async () => {
        try {
          return await submitApplication();
        } catch (e) {
          if (e instanceof PartnerSignupError && e.code === 'INCOMPLETE' && e.missing?.length) {
            setMissing(new Set(e.missing));
            const first = e.missing.find(isFormStep);
            if (first) setOpenStep(first);
          }
          throw e;
        }
      })
      .then((ok) => {
        if (ok) window.scrollTo({ top: 0, behavior: 'smooth' });
      });
  };

  const renderForm = (step: FormStep) => {
    if (step === 'SHOP_DETAILS') return <ShopAddressStep {...stepProps} />;
    if (step === 'LICENCES') return <LicencesStep {...stepProps} />;
    if (step === 'DOCUMENTS') return <DocumentsStep {...stepProps} uploadAvailable={features.documentUpload} />;
    return <BankStep {...stepProps} bankAvailable={features.bankDetails} />;
  };

  return (
    <section className="bg-card border border-line rounded-2xl p-4 sm:p-5">
      <h2 className="text-sm font-bold mb-3">Your setup checklist</h2>
      <ol className="space-y-2">
        {progress.steps.map((listed) => {
          // Changes requested: it has to be sent again, so "Sent for review" is not done yet.
          const step =
            listed.key === 'SUBMITTED' && application.status === 'CHANGES_REQUESTED' ? { ...listed, done: false } : listed;
          const isNext = step.key === progress.nextStep;
          const flagged = missing.has(step.key);
          const icon = step.done ? (
            <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-label="Done" />
          ) : (
            <Circle
              className={`w-5 h-5 shrink-0 ${flagged ? 'text-error' : isNext ? 'text-brand-ink' : 'text-ink-subtle'}`}
              aria-label="Not done"
            />
          );
          const title = (
            <span className={`text-sm ${step.done ? 'text-ink' : isNext || flagged ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
              {step.label}
            </span>
          );

          if (!isFormStep(step.key)) {
            return (
              <li key={step.key} className="flex items-center gap-3 px-1 py-2">
                {icon}
                {title}
              </li>
            );
          }

          const key = step.key;
          const open = editable && openStep === key;
          return (
            <li
              key={key}
              ref={open ? openRef : undefined}
              className={`scroll-mt-20 rounded-xl border ${flagged ? 'border-error' : open ? 'border-brand' : 'border-line'} overflow-hidden`}
            >
              {editable ? (
                <button
                  type="button"
                  onClick={() => setOpenStep(open ? null : key)}
                  aria-expanded={open}
                  className="w-full flex items-start gap-3 px-3 py-3 text-left cursor-pointer hover:bg-surface-muted"
                >
                  {icon}
                  <span className="min-w-0 flex-1">
                    {title}
                    {flagged && <span className="block text-[11px] text-error font-semibold">Please finish this step</span>}
                    {!open && <StepSummary step={key} application={application} />}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-ink-muted shrink-0 mt-0.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <div className="flex items-start gap-3 px-3 py-3">
                  {icon}
                  <span className="min-w-0 flex-1">
                    {title}
                    <StepSummary step={key} application={application} />
                  </span>
                </div>
              )}
              {open && <div className="px-3 pb-3 pt-1 border-t border-line">{renderForm(key)}</div>}
            </li>
          );
        })}
      </ol>

      {editable && (
        <div className="mt-4 space-y-2">
          {submit.error && (
            <p className="text-xs text-error font-medium" role="alert">
              {submit.error}
            </p>
          )}
          <Button
            fullWidth
            onClick={handleSubmit}
            disabled={!readyToSubmit || submit.saving}
            isLoading={submit.saving}
            leftIcon={<Send className="w-4 h-4" />}
          >
            {application.status === 'CHANGES_REQUESTED' ? 'Send for review again' : 'Send for review'}
          </Button>
          {!readyToSubmit && (
            <p className="text-[11px] text-ink-muted text-center">Finish every step above to send your registration.</p>
          )}
        </div>
      )}
    </section>
  );
};
