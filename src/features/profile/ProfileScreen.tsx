import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  KeyRound,
  Mail,
  RotateCcw,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { TazgoLoader } from '../../components/feedback/TazgoLoader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { AuthPasswordField } from '../auth/components/AuthPasswordField';
import { PhoneOtpForm } from '../auth/components/PhoneOtpForm';
import { toIndianE164 } from '../../lib/authClient';
import { usePush } from '../push/usePush';
import {
  changePassword,
  fetchProfile,
  removePhoto,
  requestEmailChange,
  setFirstPassword,
  shrinkPhoto,
  updateName,
  uploadPhoto,
  type ProfileFeatures,
  type ProfileSummary,
} from './profileApi';

export interface ProfileNotice {
  tone: 'success' | 'error';
  text: string;
}

export interface ProfileScreenProps {
  /** Message to show on arrival (e.g. back from the email change link). */
  notice?: ProfileNotice | null;
  /** Return to partner registration after adding its required mobile number. */
  onPhoneSaved?: () => void;
  onBack: () => void;
  /** Called when nobody is signed in (e.g. the session ended). */
  onRequireLogin: () => void;
}

const errorText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

const formatPhone = (e164: string) => e164.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'TZ';

const Section: React.FC<{ icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }> = ({
  icon,
  title,
  hint,
  children,
}) => (
  <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-4">
    <div className="flex items-start gap-3">
      <span className="w-9 h-9 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {hint && <p className="text-xs text-ink-muted mt-0.5">{hint}</p>}
      </div>
    </div>
    {children}
  </section>
);

const Notice: React.FC<{ tone: 'success' | 'error' | 'info'; children: React.ReactNode }> = ({ tone, children }) => (
  <p
    role={tone === 'error' ? 'alert' : 'status'}
    className={`text-xs font-medium flex items-start gap-1.5 ${
      tone === 'success' ? 'text-success' : tone === 'error' ? 'text-error' : 'text-ink-muted'
    }`}
  >
    {tone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 mt-px shrink-0" />}
    <span>{children}</span>
  </p>
);

type Status = { tone: 'success' | 'error' | 'info'; text: string } | null;

/** Profile & account settings: name, photo, email, mobile number and password. */
export const ProfileScreen: React.FC<ProfileScreenProps> = ({ notice, onPhoneSaved, onBack, onRequireLogin }) => {
  const { authUser, authLoading, reloadAccount } = useAuth();
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [features, setFeatures] = useState<ProfileFeatures | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Several loads can overlap (session reloads after a change): only the latest may set the page.
  const loadRequest = useRef(0);
  const load = useCallback(async () => {
    const requestId = ++loadRequest.current;
    setLoadError(null);
    try {
      const data = await fetchProfile();
      if (requestId !== loadRequest.current) return;
      setProfile(data.profile);
      setFeatures(data.features);
    } catch (e) {
      if (requestId !== loadRequest.current) return;
      setLoadError(errorText(e, 'Unable to load your profile right now.'));
    } finally {
      if (requestId === loadRequest.current) setLoading(false);
    }
  }, []);

  const signedIn = Boolean(authUser);
  useEffect(() => {
    if (authLoading) return;
    if (!signedIn) {
      onRequireLogin();
      return;
    }
    void load();
  }, [authLoading, signedIn, load, onRequireLogin]);

  /** After a change: reload the session (header name / photo) and this page. */
  const refreshAll = useCallback(async () => {
    await reloadAccount();
    await load();
  }, [reloadAccount, load]);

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
            <h1 className="text-base font-bold">Profile &amp; settings</h1>
            <p className="text-[11px] text-ink-muted">प्रोफ़ाइल और खाता</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-3 sm:px-6 py-5 space-y-4">
        {notice && (
          <div
            className={`rounded-2xl border px-4 py-3 ${
              notice.tone === 'success' ? 'border-success-line bg-success-soft' : 'border-error bg-error-soft'
            }`}
          >
            <Notice tone={notice.tone}>{notice.text}</Notice>
          </div>
        )}
        {/* Only the first load replaces the page: refreshes after a save keep the forms and
            their messages on screen. */}
        {!profile && (loading || authLoading) ? (
          <div className="flex justify-center py-16">
            <TazgoLoader inline size={96} messages={['Loading your profile…']} />
          </div>
        ) : !profile || !features ? (
          <div className="bg-card border border-line rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm text-error">{loadError ?? 'Unable to load your profile right now.'}</p>
            <Button variant="secondary" size="sm" leftIcon={<RotateCcw className="w-3.5 h-3.5" />} onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            {loadError && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
                <Notice tone="error">{loadError}</Notice>
                <Button variant="secondary" size="sm" onClick={() => void load()}>
                  Retry
                </Button>
              </div>
            )}
            <PhotoSection profile={profile} features={features} onChanged={refreshAll} />
            <NameSection profile={profile} onChanged={refreshAll} />
            <PhoneSection
              profile={profile}
              phoneOtp={features.phoneOtp}
              onChanged={refreshAll}
              onReload={load}
              onPhoneSaved={onPhoneSaved}
            />
            <EmailSection profile={profile} features={features} />
            <PasswordSection profile={profile} phoneOtp={features.phoneOtp} onChanged={refreshAll} />
            <NotificationsSection />
          </>
        )}
      </main>
    </div>
  );
};

const PhotoSection: React.FC<{ profile: ProfileSummary; features: ProfileFeatures; onChanged: () => Promise<void> }> = ({
  profile,
  features,
  onChanged,
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    setBusy('upload');
    try {
      await uploadPhoto(await shrinkPhoto(file));
      await onChanged();
      setStatus({ tone: 'success', text: 'Photo updated.' });
    } catch (e) {
      setStatus({ tone: 'error', text: errorText(e, 'Could not save your photo. Please try again.') });
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const handleRemove = async () => {
    setStatus(null);
    setBusy('remove');
    try {
      await removePhoto();
      await onChanged();
      setStatus({ tone: 'success', text: 'Photo removed.' });
    } catch (e) {
      setStatus({ tone: 'error', text: errorText(e, 'Could not remove your photo. Please try again.') });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section icon={<Camera className="w-4 h-4" />} title="Profile photo" hint="Shown in your account menu.">
      <div className="flex items-center gap-4">
        {profile.image ? (
          <img src={profile.image} alt="Your profile photo" className="w-20 h-20 rounded-full object-cover border border-line" />
        ) : (
          <span className="w-20 h-20 rounded-full bg-brand text-on-brand flex items-center justify-center text-xl font-bold">
            {initialsOf(profile.name || 'Tazgo')}
          </span>
        )}
        {features.avatarUpload ? (
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <Button
              size="sm"
              variant="secondary"
              isLoading={busy === 'upload'}
              disabled={busy !== null}
              leftIcon={<Camera className="w-3.5 h-3.5" />}
              onClick={() => fileInput.current?.click()}
            >
              {profile.image ? 'Change photo' : 'Add photo'}
            </Button>
            {profile.image && (
              <Button
                size="sm"
                variant="ghost"
                isLoading={busy === 'remove'}
                disabled={busy !== null}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => void handleRemove()}
              >
                Remove
              </Button>
            )}
          </div>
        ) : (
          <Notice tone="info">Photo upload is not available yet.</Notice>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
    </Section>
  );
};

const NameSection: React.FC<{ profile: ProfileSummary; onChanged: () => Promise<void> }> = ({ profile, onChanged }) => {
  const [name, setName] = useState(profile.name);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const trimmed = name.replace(/\s+/g, ' ').trim();

  // Show the saved form of the name (e.g. extra spaces removed) once the profile reloads.
  useEffect(() => {
    setName(profile.name);
  }, [profile.name]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed) {
      setStatus({ tone: 'error', text: 'Please enter your name.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await updateName(trimmed);
      setStatus({ tone: 'success', text: 'Name saved.' });
      void onChanged();
    } catch (e) {
      setStatus({ tone: 'error', text: errorText(e, 'Unable to save your name right now.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section icon={<User className="w-4 h-4" />} title="Name" hint="Partners see this name on your orders.">
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          maxLength={80}
          placeholder="Your name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setStatus(null);
          }}
        />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">{status && <Notice tone={status.tone}>{status.text}</Notice>}</div>
          <Button type="submit" size="sm" isLoading={saving} disabled={saving || !trimmed || trimmed === profile.name}>
            Save name
          </Button>
        </div>
      </form>
    </Section>
  );
};

const PhoneSection: React.FC<{
  profile: ProfileSummary;
  phoneOtp: boolean;
  /** After an OTP change: reload the session and this page. */
  onChanged: () => Promise<void>;
  /** After a save without OTP (the account is already reloaded): reload this page only. */
  onReload: () => Promise<void>;
  /** Resume the page that sent the user here after a successful save. */
  onPhoneSaved?: () => void;
}> = ({ profile, phoneOtp, onChanged, onReload, onPhoneSaved }) => {
  const { savePhoneNumber } = useAuth();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [mobile, setMobile] = useState('');
  const [mobileError, setMobileError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  // No SMS provider yet (phone OTP off): the number is saved without a code.
  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!toIndianE164(mobile)) {
      setMobileError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (profile.phoneNumber && toIndianE164(mobile) === profile.phoneNumber) {
      setMobileError('This is already your mobile number.');
      return;
    }
    setSaving(true);
    setMobileError(undefined);
    try {
      // Saves and reloads the account; then show the new number here before saying it is saved.
      await savePhoneNumber(mobile);
      await onReload();
      setEditing(false);
      setMobile('');
      setStatus({ tone: 'success', text: 'Mobile number saved.' });
      onPhoneSaved?.();
    } catch (e) {
      setMobileError(errorText(e, 'Unable to save your mobile number right now.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      icon={<Smartphone className="w-4 h-4" />}
      title="Mobile number"
      hint={
        phoneOtp
          ? 'Used to sign in and for delivery updates. A new number is confirmed with an SMS code.'
          : 'Shops use it to reach you about your orders.'
      }
    >
      <p className="text-sm font-semibold">
        {profile.phoneNumber ? formatPhone(profile.phoneNumber) : <span className="text-ink-muted font-normal">No mobile number yet</span>}
      </p>
      {editing && !phoneOtp ? (
        <form onSubmit={handleSave} noValidate className="space-y-3">
          <Input
            label={profile.phoneNumber ? 'New mobile number' : 'Mobile number'}
            name="mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="e.g. 98765 43210"
            value={mobile}
            onChange={(e) => {
              setMobile(e.target.value);
              setMobileError(undefined);
            }}
            leftIcon={<Smartphone className="w-4 h-4" />}
            error={mobileError}
          />
          <div className="flex gap-2">
            <Button size="sm" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : editing ? (
        <div className="space-y-3">
          <PhoneOtpForm
            mobileLabel={profile.phoneNumber ? 'New mobile number' : 'Mobile number'}
            currentMobile={profile.phoneNumber}
            verifyLabel="Verify & save"
            onVerified={async () => {
              setEditing(false);
              setStatus({ tone: 'success', text: 'Mobile number updated.' });
              await onChanged();
              onPhoneSaved?.();
            }}
          />
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">{status && <Notice tone={status.tone}>{status.text}</Notice>}</div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setStatus(null);
              setEditing(true);
            }}
          >
            {profile.phoneNumber ? 'Change number' : 'Add number'}
          </Button>
        </div>
      )}
    </Section>
  );
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EmailSection: React.FC<{ profile: ProfileSummary; features: ProfileFeatures }> = ({ profile, features }) => {
  const [editing, setEditing] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const email = newEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      setStatus({ tone: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (email === profile.email) {
      setStatus({ tone: 'error', text: 'This is already your email address.' });
      return;
    }
    setSending(true);
    setStatus(null);
    try {
      await requestEmailChange(email);
      setEditing(false);
      setNewEmail('');
      setStatus({
        tone: 'success',
        text: `We sent a link to ${email}. Open it to confirm the change${profile.email ? `; until then your email stays ${profile.email}` : ''}.`,
      });
    } catch (e) {
      setStatus({ tone: 'error', text: errorText(e, 'Unable to change your email right now.') });
    } finally {
      setSending(false);
    }
  };

  return (
    <Section icon={<Mail className="w-4 h-4" />} title="Email" hint="A new address is confirmed with a link sent to it.">
      <div className="flex flex-wrap items-center gap-2">
        {profile.email ? (
          <>
            <span className="text-sm font-semibold break-all">{profile.email}</span>
            <span
              className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                profile.emailVerified ? 'bg-success-soft text-success' : 'bg-surface-muted text-ink-muted'
              }`}
            >
              {profile.emailVerified ? 'Verified' : 'Not verified'}
            </span>
          </>
        ) : (
          <span className="text-sm text-ink-muted">No email added</span>
        )}
      </div>
      {!features.emailChange ? (
        <Notice tone="info">Changing your email is not available yet.</Notice>
      ) : editing ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <Input
            label={profile.email ? 'New email address' : 'Email address'}
            name="newEmail"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              setStatus(null);
            }}
            leftIcon={<Mail className="w-4 h-4" />}
            error={status?.tone === 'error' ? status.text : undefined}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={sending} disabled={sending}>
              Send link
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">{status && <Notice tone={status.tone}>{status.text}</Notice>}</div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setStatus(null);
              setEditing(true);
            }}
          >
            {profile.email ? 'Change email' : 'Add email'}
          </Button>
        </div>
      )}
    </Section>
  );
};

const PASSWORD_MIN = 8;

const PasswordSection: React.FC<{ profile: ProfileSummary; phoneOtp: boolean; onChanged: () => Promise<void> }> = ({
  profile,
  phoneOtp,
  onChanged,
}) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (profile.hasPassword && !current) found.current = 'Please enter your current password.';
    if (next.length < PASSWORD_MIN) found.next = `Use at least ${PASSWORD_MIN} characters.`;
    else if (next.length > 128) found.next = 'Use at most 128 characters.';
    if (confirm !== next) found.confirm = 'The passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setStatus(null);
    try {
      if (profile.hasPassword) await changePassword(current, next, signOutOthers);
      else await setFirstPassword(next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setStatus({ tone: 'success', text: profile.hasPassword ? 'Password changed.' : 'Password set.' });
      void onChanged();
    } catch (e) {
      setStatus({ tone: 'error', text: errorText(e, 'Unable to save your password right now.') });
    } finally {
      setSaving(false);
    }
  };

  const signInHint = [
    profile.phoneNumber ? 'your mobile number' : null,
    profile.email ? 'your email' : null,
  ]
    .filter(Boolean)
    .join(' or ');

  return (
    <Section
      icon={<KeyRound className="w-4 h-4" />}
      title={profile.hasPassword ? 'Change password' : 'Set a password'}
      hint={
        profile.hasPassword
          ? `Forgot it? Sign out and use "Forgot password" with your ${phoneOtp ? 'mobile number or ' : ''}email.`
          : phoneOtp
          ? `You sign in with an OTP${profile.providers.includes('google') ? ' or Google' : ''} today. With a password you can also sign in with ${signInHint || 'your mobile number'} and a password.`
          : `You sign in with Google today. With a password you can also sign in with ${profile.email || 'your email'} and a password.`
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        {profile.hasPassword && (
          <AuthPasswordField
            label="Current password"
            name="currentPassword"
            autoComplete="current-password"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              setErrors((p) => ({ ...p, current: undefined }));
            }}
            error={errors.current}
          />
        )}
        <AuthPasswordField
          label="New password"
          name="newPassword"
          autoComplete="new-password"
          helperText={`At least ${PASSWORD_MIN} characters.`}
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            setErrors((p) => ({ ...p, next: undefined }));
          }}
          error={errors.next}
        />
        <AuthPasswordField
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setErrors((p) => ({ ...p, confirm: undefined }));
          }}
          error={errors.confirm}
        />
        {profile.hasPassword && (
          <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={signOutOthers}
              onChange={(e) => setSignOutOthers(e.target.checked)}
              className="w-4 h-4 rounded accent-brand cursor-pointer"
            />
            Sign out on my other devices
          </label>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">{status && <Notice tone={status.tone}>{status.text}</Notice>}</div>
          <Button type="submit" size="sm" isLoading={saving} disabled={saving}>
            {profile.hasPassword ? 'Change password' : 'Set password'}
          </Button>
        </div>
      </form>
    </Section>
  );
};

const PUSH_TEXT: Record<'install' | 'unsupported' | 'blocked' | 'ask' | 'on' | 'paused', string> = {
  install: 'On iPhone and iPad: tap Share, then "Add to Home Screen", and open Tazgo from there to turn on notifications.',
  unsupported: 'This browser can’t show notifications. Try Chrome, Edge, Firefox or Safari.',
  blocked: 'Notifications are blocked for Tazgo. Allow them in your browser’s site settings (the icon next to the address), then reload.',
  ask: 'Off on this device.',
  on: 'On for this device.',
  paused: 'Off on this device.',
};

/** Push notifications for this browser (orders, Partner alerts). Hidden when push isn't set up. */
const NotificationsSection: React.FC = () => {
  const { state, busy, error, turnOn, turnOff, language, setLanguage } = usePush();
  if (state === 'off') return null;
  const canToggle = state === 'ask' || state === 'on' || state === 'paused';
  return (
    <Section icon={<Bell className="w-4 h-4" />} title="Notifications" hint="Order updates and alerts, even when Tazgo is closed.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Notice tone={state === 'on' ? 'success' : 'info'}>{PUSH_TEXT[state]}</Notice>
        {canToggle && (
          <Button
            size="sm"
            variant={state === 'on' ? 'secondary' : 'primary'}
            disabled={busy}
            onClick={() => void (state === 'on' ? turnOff() : turnOn())}
          >
            {busy ? 'Please wait…' : state === 'on' ? 'Turn off' : 'Turn on'}
          </Button>
        )}
      </div>
      {(state === 'on' || state === 'ask' || state === 'paused') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-ink" id="push-language-label">Notification language</span>
          <div className="flex gap-2" role="group" aria-labelledby="push-language-label">
            {([['en', 'English'], ['hi', 'हिंदी']] as const).map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                variant={language === value ? 'primary' : 'secondary'}
                aria-pressed={language === value}
                disabled={busy}
                onClick={() => { if (language !== value) void setLanguage(value); }}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </Section>
  );
};
