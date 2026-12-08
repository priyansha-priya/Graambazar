import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { TazgoLoader } from '../../components/feedback/TazgoLoader';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  PartyPopper,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { useAuth } from '../../contexts/AuthContext';
import {
  PartnerSignupError,
  fetchMyPartnerApplication,
  isPlaceholderName,
  startPartnerApplication,
  type MyPartnerApplication,
  type PartnerSignupFeatures,
  type SignupSection,
} from './partnerSignupApi';
import { PartnerChecklist } from './PartnerChecklist';
import { PartnerSubmittedCelebration } from './PartnerSubmittedCelebration';

export interface BecomePartnerScreenProps {
  onBack: () => void;
  /** Open the login screen (it returns here). */
  onRequireLogin: () => void;
  /** The account has no verified mobile number yet. */
  onVerifyPhone: () => void;
  /** Open the partner portal (for accounts that already have a store). */
  onOpenPartnerPortal: () => void;
  /** The application is approved (its store exists now): reload the account's store list. */
  onApproved?: () => void;
  /** The signed-in account already manages a store (from `/api/seller/my-stores`). */
  hasStore?: boolean;
  /** The store list is still loading: wait before offering the form. */
  checkingStore?: boolean;
  /** The registration was sent for review and its confirmation was shown: leave for the home page. */
  onSubmitted?: () => void;
}

const SHOP_NAME_MAX = 80;
const PINCODE = /^[1-9][0-9]{5}$/;
const DRAFT_KEY = 'tazgo_partner_signup_draft:';

type FieldErrors = Partial<Record<'businessName' | 'verticalId' | 'pincode' | 'ownerName', string>>;
type SignupDraft = { businessName: string; verticalId: string; pincode: string; ownerName: string };

function readSignupDraft(userId: string | null): SignupDraft {
  const empty: SignupDraft = { businessName: '', verticalId: '', pincode: '', ownerName: '' };
  if (!userId) return empty;
  try {
    const value = sessionStorage.getItem(`${DRAFT_KEY}${userId}`);
    if (!value) return empty;
    const draft = JSON.parse(value) as Partial<SignupDraft>;
    return {
      businessName: typeof draft.businessName === 'string' ? draft.businessName.slice(0, SHOP_NAME_MAX) : '',
      verticalId: typeof draft.verticalId === 'string' ? draft.verticalId.slice(0, 80) : '',
      pincode: typeof draft.pincode === 'string' ? draft.pincode.replace(/\D/g, '').slice(0, 6) : '',
      ownerName: typeof draft.ownerName === 'string' ? draft.ownerName.slice(0, 80) : '',
    };
  } catch {
    return empty;
  }
}

const formatPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
};

/** After starting again: what was kept, and each document to upload again with our team's reason. */
function carriedOverNotice(rejected: MyPartnerApplication, started: MyPartnerApplication): string {
  const notAccepted = rejected.documents
    .filter((d) => d.status === 'REJECTED')
    .map((d) => (d.rejectionReason ? `${d.label} (${d.rejectionReason})` : d.label));
  const kept = started.documents.length;
  const intro = kept
    ? `We kept your earlier details and ${kept} document${kept === 1 ? '' : 's'}.`
    : 'We kept your earlier details.';
  return notAccepted.length ? `${intro} Please upload again: ${notAccepted.join('; ')}.` : `${intro} Check each step, then send it for review.`;
}

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <section className={`bg-card border border-line rounded-2xl p-4 sm:p-5 ${className}`}>{children}</section>
);

/** "Become a Tazgo partner": start with three fields, then follow the checklist. */
export const BecomePartnerScreen: React.FC<BecomePartnerScreenProps> = ({
  onBack,
  onRequireLogin,
  onVerifyPhone,
  onOpenPartnerPortal,
  onApproved,
  hasStore = false,
  checkingStore = false,
  onSubmitted,
}) => {
  const { authUser, dbProfile, authLoading, needsPhoneVerification, phoneOtpEnabled } = useAuth();
  const userId = authUser?.uid ?? null;
  const signedIn = userId !== null;
  const [initialDraft] = useState(() => readSignupDraft(userId));
  const [application, setApplication] = useState<MyPartnerApplication | null>(null);
  const [sections, setSections] = useState<SignupSection[]>([]);
  const [features, setFeatures] = useState<PartnerSignupFeatures>({ documentUpload: false, bankDetails: false });
  /** Shown above the checklist, e.g. when it went to review from another device meanwhile. */
  const [notice, setNotice] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [alreadyPartner, setAlreadyPartner] = useState(false);

  const [businessName, setBusinessName] = useState(initialDraft.businessName);
  const [verticalId, setVerticalId] = useState(initialDraft.verticalId);
  const [pincode, setPincode] = useState(initialDraft.pincode);
  const [ownerName, setOwnerName] = useState(initialDraft.ownerName);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [forceOwnerName, setForceOwnerName] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  /** Just sent for review: the confirmation shows, then the home page. */
  const [celebrating, setCelebrating] = useState<MyPartnerApplication | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchMyPartnerApplication();
      setApplication(data.application);
      setSections(data.verticals);
      setFeatures(data.features);
      setLoaded(true);
    } catch (e) {
      if (e instanceof PartnerSignupError && e.status === 401) setSessionExpired(true);
      else if (e instanceof PartnerSignupError && e.code === 'PHONE_VERIFICATION_REQUIRED') setPhoneRequired(true);
      else setLoadError(e instanceof Error ? e.message : 'Unable to load your partner registration right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Wait for the first store list only; later refreshes must not hide the form.
  const [storeKnown, setStoreKnown] = useState(!checkingStore);
  useEffect(() => {
    if (!checkingStore) setStoreKnown(true);
  }, [checkingStore]);

  // Phone OTP off: the account may have no mobile number yet (saved in Profile, no code).
  const missingPhone = !phoneOtpEnabled && signedIn && dbProfile !== null && !dbProfile.phone;
  const blockedByPhone = needsPhoneVerification || phoneRequired || missingPhone;

  // Profile temporarily unmounts this screen. Keep the unfinished form for this tab and
  // account, then clear it as soon as the server has an application for the user.
  useEffect(() => {
    if (!userId || application) return;
    try {
      sessionStorage.setItem(
        `${DRAFT_KEY}${userId}`,
        JSON.stringify({ businessName, verticalId, pincode, ownerName } satisfies SignupDraft),
      );
    } catch {
      // The form still works when browser storage is unavailable.
    }
  }, [userId, application, businessName, verticalId, pincode, ownerName]);
  useEffect(() => {
    if (!userId || !application) return;
    try {
      sessionStorage.removeItem(`${DRAFT_KEY}${userId}`);
    } catch {
      // The saved application remains authoritative if storage is unavailable.
    }
  }, [userId, application]);
  // Load once per signed-in account: the session refreshes (authLoading flips) must not reload.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (authLoading) return;
    // Signed out: show a sign-in card (opening login here would loop when the user backs out of it).
    if (!userId || needsPhoneVerification) {
      setLoading(false);
      return;
    }
    if (loadedFor.current === userId) return;
    loadedFor.current = userId;
    void load();
  }, [authLoading, userId, needsPhoneVerification, load]);

  // Rejected: start the form from that registration (fields the partner already typed here win).
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (application?.status !== 'REJECTED' || prefilledFor.current === application.id) return;
    prefilledFor.current = application.id;
    setBusinessName((v) => v || application.businessName);
    setVerticalId((v) => v || (sections.some((s) => s.id === application.verticalId) ? application.verticalId : ''));
    setPincode((v) => v || application.pincode);
  }, [application, sections]);

  const accountName = dbProfile?.displayName || authUser?.displayName || '';
  // Same source as the backend (the stored account name); NAME_REQUIRED from the server also shows the field.
  const needsOwnerName = forceOwnerName || isPlaceholderName(dbProfile ? dbProfile.displayName : accountName);
  const accountPhone = dbProfile?.phone || authUser?.phoneNumber || '';
  const sectionName = (id: string) => sections.find((s) => s.id === id)?.name ?? id;

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const name = businessName.replace(/\s+/g, ' ').trim();
    if (name.length < 2) errors.businessName = 'Please enter your shop name.';
    else if (name.length > SHOP_NAME_MAX) errors.businessName = `Shop name can be at most ${SHOP_NAME_MAX} characters.`;
    if (!verticalId) errors.verticalId = 'Please choose what you sell.';
    if (!PINCODE.test(pincode.trim())) errors.pincode = 'Please enter a valid 6-digit pincode.';
    if (needsOwnerName && !ownerName.trim()) errors.ownerName = 'Please enter your name.';
    return errors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const errors = validate();
    setFieldErrors(errors);
    setSubmitError(null);
    if (Object.keys(errors).length > 0) return;
    submittingRef.current = true;
    setSubmitting(true);
    // Starting again: the server copies the rejected registration except the documents our team
    // did not accept. Name those (with the reason) so the partner knows what to upload again.
    const rejected = application?.status === 'REJECTED' ? application : null;
    try {
      const started = await startPartnerApplication({
        businessName: businessName.trim(),
        verticalId,
        pincode: pincode.trim(),
        ...(needsOwnerName ? { ownerName: ownerName.trim() } : {}),
      });
      setApplication(started);
      if (rejected) setNotice(carriedOverNotice(rejected, started));
    } catch (e) {
      if (e instanceof PartnerSignupError) {
        if (e.status === 401) setSessionExpired(true);
        else if (e.code === 'PHONE_VERIFICATION_REQUIRED' || e.code === 'PHONE_REQUIRED') setPhoneRequired(true);
        else if (e.code === 'ALREADY_SELLER') setAlreadyPartner(true);
        else if (e.code === 'APPLICATION_EXISTS') await load();
        else if (e.field === 'ownerName') {
          setForceOwnerName(true);
          setFieldErrors({ ownerName: e.message });
        } else if (e.field === 'businessName' || e.field === 'verticalId' || e.field === 'pincode') {
          setFieldErrors({ [e.field]: e.message });
        } else setSubmitError(e.message);
      } else {
        setSubmitError('Unable to start your partner registration right now.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const status = application?.status;
  const showForm = loaded && !alreadyPartner && !hasStore && (!application || status === 'REJECTED');

  /** Errors every step handles the same way: signed out, or the application changed meanwhile. */
  const handleStepError = useCallback(
    (e: unknown): boolean => {
      if (!(e instanceof PartnerSignupError)) return false;
      if (e.status === 401) {
        setSessionExpired(true);
        return true;
      }
      if (e.code === 'NOT_EDITABLE' || e.code === 'NO_APPLICATION') {
        setNotice(
          e.code === 'NOT_EDITABLE'
            ? 'Your registration is with our team for review, so it cannot be changed now.'
            : 'Your partner registration was not found. Please check it below.'
        );
        void load();
        return true;
      }
      return false;
    },
    [load]
  );

  const applicationRef = useRef(application);
  applicationRef.current = application;
  const handleSaved = useCallback((next: MyPartnerApplication) => {
    setNotice(null);
    // Sent for review just now (not a reload of one already in review): celebrate, then go home.
    if (next.status === 'PENDING_REVIEW' && applicationRef.current?.editable) setCelebrating(next);
    setApplication(next);
  }, []);

  // Approved: the store exists now, so the partner portal must load the store list again.
  const approvedFor = useRef<string | null>(null);
  useEffect(() => {
    if (status !== 'APPROVED' || !application || hasStore || approvedFor.current === application.id) return;
    approvedFor.current = application.id;
    onApproved?.();
  }, [status, application, hasStore, onApproved]);

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-40 bg-card border-b border-line">
        <div className="max-w-2xl mx-auto px-3 sm:px-6 h-14 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl hover:bg-surface-muted flex items-center justify-center cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="leading-tight">
            <h1 className="text-base font-bold">Become a Tazgo partner</h1>
            <p className="text-[11px] text-ink-muted">Tazgo पार्टनर बनें</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-3 sm:px-6 py-5 space-y-4">
        {(authLoading && !loaded) || (loading && !blockedByPhone) || (signedIn && !storeKnown && !hasStore) ? (
          <div className="flex justify-center py-16">
            <TazgoLoader inline size={96} messages={['Loading your partner registration…']} />
          </div>
        ) : !signedIn || sessionExpired ? (
          <Card className="text-center space-y-3">
            <Store className="w-8 h-8 mx-auto text-brand-ink" />
            <h2 className="text-sm font-bold">Sign in to become a partner</h2>
            <p className="text-xs text-ink-muted">Sell on Tazgo with your mobile number. It takes about a minute to start.</p>
            <Button size="sm" onClick={onRequireLogin}>
              Sign in
            </Button>
          </Card>
        ) : blockedByPhone ? (
          <Card className="text-center space-y-3">
            <PhoneCall className="w-8 h-8 mx-auto text-brand-ink" />
            <h2 className="text-sm font-bold">
              {phoneOtpEnabled ? 'Verify your mobile number first' : 'Add your mobile number first'}
            </h2>
            <p className="text-xs text-ink-muted">
              Partners are registered on their mobile number, so our team can reach you while you set up.
            </p>
            <Button size="sm" onClick={onVerifyPhone}>
              {phoneOtpEnabled ? 'Verify mobile number' : 'Add mobile number'}
            </Button>
          </Card>
        ) : loadError ? (
          <Card className="text-center space-y-3">
            <p className="text-sm text-error" role="alert">
              {loadError}
            </p>
            <Button variant="secondary" size="sm" leftIcon={<RotateCcw className="w-3.5 h-3.5" />} onClick={() => void load()}>
              Try again
            </Button>
          </Card>
        ) : status === 'APPROVED' && application ? (
          <Card className="text-center space-y-3">
            <PartyPopper className="w-8 h-8 mx-auto text-success" />
            <h2 className="text-sm font-bold">You're approved! {application.businessName} is now a Tazgo partner</h2>
            <p className="text-xs text-ink-muted">
              Your store starts <span className="font-semibold text-ink">paused</span>, so customers don't see it yet. Add
              your products and prices in the partner portal, then turn the store on.
            </p>
            <Button size="sm" leftIcon={<Store className="w-3.5 h-3.5" />} onClick={onOpenPartnerPortal}>
              Open partner portal
            </Button>
          </Card>
        ) : alreadyPartner || hasStore ? (
          <Card className="text-center space-y-3">
            <ShieldCheck className="w-8 h-8 mx-auto text-success" />
            <h2 className="text-sm font-bold">You're already a Tazgo partner</h2>
            <p className="text-xs text-ink-muted">Manage your store, orders and products from the partner portal.</p>
            <Button size="sm" leftIcon={<Store className="w-3.5 h-3.5" />} onClick={onOpenPartnerPortal}>
              Open partner dashboard
            </Button>
          </Card>
        ) : showForm ? (
          <>
            {status === 'REJECTED' && application && (
              <div className="rounded-2xl border border-error bg-error-soft px-4 py-3 text-xs space-y-1" role="status">
                <p className="font-bold text-error flex items-center gap-1.5">
                  <XCircle className="w-3.5 h-3.5" /> Your registration for {application.businessName} was not approved
                </p>
                {application.reviewNotes && <p className="text-ink">Reason: {application.reviewNotes}</p>}
                {application.documents.some((d) => d.status === 'REJECTED') && (
                  <p className="text-ink">
                    Not accepted:{' '}
                    {application.documents
                      .filter((d) => d.status === 'REJECTED')
                      .map((d) => (d.rejectionReason ? `${d.label} (${d.rejectionReason})` : d.label))
                      .join('; ')}
                  </p>
                )}
                <p className="text-ink-muted">
                  Start again below: your address, licences, bank details and the other documents are kept, so you only
                  fix what was not accepted.
                </p>
              </div>
            )}
            <Card className="space-y-1">
              <h2 className="text-sm font-bold">Sell on Tazgo</h2>
              <p className="text-xs text-ink-muted">
                Start with three details. You can add your address, licences and bank account next, and our team will
                help if you get stuck.
              </p>
            </Card>
            <Card>
              <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)} noValidate>
                <p className="text-xs text-ink-muted">
                  Registering as{' '}
                  <span className="font-semibold text-ink">
                    {needsOwnerName ? 'you' : accountName}
                    {accountPhone ? ` · ${formatPhone(accountPhone)}` : ''}
                  </span>
                </p>
                {needsOwnerName && (
                  <Input
                    label="Your name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    error={fieldErrors.ownerName}
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                )}
                <Input
                  label="Shop name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  error={fieldErrors.businessName}
                  placeholder="e.g. Sharma Kirana Store"
                  maxLength={SHOP_NAME_MAX}
                  required
                />
                <Select
                  label="What do you sell?"
                  value={verticalId}
                  onChange={(e) => setVerticalId(e.target.value)}
                  error={fieldErrors.verticalId}
                  placeholder="Choose a section"
                  options={sections.map((s) => ({ label: s.name, value: s.id }))}
                  required
                />
                <Input
                  label="Shop pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  error={fieldErrors.pincode}
                  inputMode="numeric"
                  placeholder="6-digit pincode"
                  required
                />
                {submitError && (
                  <p className="text-xs text-error font-medium" role="alert">
                    {submitError}
                  </p>
                )}
                <Button type="submit" fullWidth isLoading={submitting} disabled={submitting}>
                  {status === 'REJECTED' ? 'Continue with my details' : 'Create partner account'}
                </Button>
              </form>
            </Card>
          </>
        ) : application ? (
          <>
            {/* Stays in view below the header while the partner fills the checklist, until it is sent. */}
            <Card className={`space-y-2 ${application.editable ? 'sticky top-[57px] z-30' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold truncate">{application.businessName}</h2>
                  <p className="text-xs text-ink-muted">
                    {sectionName(application.verticalId)} · {application.pincode}
                  </p>
                </div>
                <span className="text-xs font-bold text-brand-ink shrink-0">{application.progress.percent}% done</span>
              </div>
              <div className="h-2 rounded-full bg-surface-muted overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-brand rounded-full origin-left transition-transform duration-300 ease-[var(--tz-ease-out)] motion-reduce:transition-none"
                  style={{ transform: `scaleX(${application.progress.percent / 100})` }}
                />
              </div>
              {status === 'PENDING_REVIEW' && (
                <p className="text-xs text-ink-muted flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" /> Under review. We'll let you know once our team has checked
                  it.
                </p>
              )}
            </Card>
            {status === 'CHANGES_REQUESTED' && (
              <div className="rounded-2xl border border-error bg-error-soft px-4 py-3 text-xs space-y-1" role="status">
                <p className="font-bold text-error flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Our team asked for changes
                </p>
                {application.reviewNotes && <p className="text-ink whitespace-pre-line">{application.reviewNotes}</p>}
                <p className="text-ink-muted">Update the steps below, then send it for review again.</p>
              </div>
            )}
            {notice && (
              <p className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-ink" role="status">
                {notice}
              </p>
            )}
            <PartnerChecklist
              application={application}
              features={features}
              onSaved={handleSaved}
              onApiError={handleStepError}
            />
            <Card className="flex items-start gap-3">
              <PhoneCall className="w-5 h-5 text-brand-ink shrink-0" />
              <p className="text-xs text-ink-muted">
                Our team may call you on {application.phone ? formatPhone(application.phone) : 'your registered number'} to
                help you finish setting up.
              </p>
            </Card>
          </>
        ) : null}
      </main>
      {celebrating && (
        <PartnerSubmittedCelebration
          businessName={celebrating.businessName}
          referenceCode={celebrating.referenceCode}
          onDone={() => {
            setCelebrating(null);
            onSubmitted?.();
          }}
        />
      )}
    </div>
  );
};
