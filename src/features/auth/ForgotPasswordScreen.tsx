import React, { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Mail, RotateCcw, Smartphone } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { toIndianE164 } from '../../lib/authClient';
import { AuthLayout } from './components/AuthLayout';
import { AuthPasswordField } from './components/AuthPasswordField';
import { AuthScreenType } from './types';

export interface ForgotPasswordScreenProps {
  onChangeScreen: (screen: AuthScreenType) => void;
  onReturnToMarketplace: () => void;
}

const RESEND_SECONDS = 30;
const PASSWORD_MIN = 8;

type Step = 'MOBILE' | 'RESET' | 'DONE' | 'EMAIL' | 'EMAIL_SENT';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Forgot password by mobile number (an SMS code confirms the new password) or by email (a link
 * opens the reset screen).
 */
export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
  onChangeScreen,
  onReturnToMarketplace,
}) => {
  const { requestPhonePasswordReset, resetPhonePassword, requestEmailPasswordReset, phoneOtpEnabled, authFeaturesLoaded } =
    useAuth();
  const [chosenStep, setStep] = useState<Step>('MOBILE');
  // No SMS provider yet (phone OTP off): reset by email link only.
  const step: Step = !phoneOtpEnabled && (chosenStep === 'MOBILE' || chosenStep === 'RESET') ? 'EMAIL' : chosenStep;
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ mobile?: string; email?: string; code?: string; password?: string; confirm?: string; form?: string }>({});
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async () => {
    if (!toIndianE164(mobile)) {
      setErrors({ mobile: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await requestPhonePasswordReset(mobile);
      setStep('RESET');
      setCode('');
      setResendIn(RESEND_SECONDS);
    } catch (e) {
      setErrors({ mobile: e instanceof Error ? e.message : 'Unable to send the code right now.' });
    } finally {
      setBusy(false);
    }
  };

  const handleMobileSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendCode();
  };

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setErrors({ email: 'Please enter a valid email address.' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await requestEmailPasswordReset(email);
      setStep('EMAIL_SENT');
    } catch (e) {
      setErrors({ email: e instanceof Error ? e.message : 'Unable to send the email right now.' });
    } finally {
      setBusy(false);
    }
  };

  const methodButton = (value: 'MOBILE' | 'EMAIL', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => {
        setStep(value);
        setErrors({});
      }}
      className={`flex-1 h-11 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
        step === value ? 'bg-card text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
      }`}
      aria-pressed={step === value}
    >
      {icon}
      {label}
    </button>
  );

  const handleResetSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (!/^\d{4,8}$/.test(code.trim())) found.code = 'Please enter the code from the SMS.';
    if (password.length < PASSWORD_MIN) found.password = `Use at least ${PASSWORD_MIN} characters.`;
    else if (password.length > 128) found.password = 'Use at most 128 characters.';
    if (confirm !== password) found.confirm = 'The passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await resetPhonePassword(mobile, code, password);
      setStep('DONE');
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Unable to reset your password right now.' });
    } finally {
      setBusy(false);
    }
  };

  const backToSignIn = (
    <div className="pt-5 border-t border-line text-center">
      <button
        type="button"
        onClick={() => onChangeScreen('LOGIN')}
        className="inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-ink-muted hover:text-brand-ink transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to sign in</span>
      </button>
    </div>
  );

  return (
    <AuthLayout
      activeScreen="FORGOT_PASSWORD"
      editorialEyebrow="Account Recovery"
      editorialHeading="Get back to your Tazgo account in moments."
      editorialSubtext="Your saved delivery addresses and order history stay protected while you recover access."
      onChangeScreen={onChangeScreen}
      onReturnToMarketplace={onReturnToMarketplace}
    >
      {step === 'EMAIL_SENT' ? (
        <div className="space-y-6 py-2 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-brand-soft text-brand-ink flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="auth-display text-2xl font-extrabold text-ink tracking-tight">Check your email</h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm mx-auto">
              If a Tazgo account uses <span className="font-semibold text-ink break-all">{email.trim()}</span>, we sent it
              a link to choose a new password. The link works for one hour.
            </p>
          </div>
          <div className="flex items-center justify-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setStep('EMAIL')}
              className="min-h-11 px-1 text-sm font-semibold text-brand-ink hover:underline cursor-pointer"
            >
              Use another email
            </button>
          </div>
          {backToSignIn}
        </div>
      ) : step === 'DONE' ? (
        <div className="space-y-6 py-2 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-brand-soft text-brand-ink flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="auth-display text-2xl font-extrabold text-ink tracking-tight">Password changed</h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm mx-auto">
              Sign in with your mobile number and your new password.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            rightIcon={<ArrowRight className="w-4 h-4" />}
            onClick={() => onChangeScreen('LOGIN')}
          >
            Go to Sign In
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3 text-left">
            <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand-ink flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="auth-display text-2xl sm:text-[1.75rem] font-extrabold text-ink tracking-tight leading-tight">
                Forgot your password?
              </h1>
              <p className="text-sm text-ink-muted leading-relaxed">
                {!authFeaturesLoaded
                  ? 'Recover access to your Tazgo account.'
                  : step === 'MOBILE'
                  ? "Enter the mobile number of your Tazgo account. We'll send an SMS code to set a new password."
                  : step === 'EMAIL'
                  ? "Enter the email of your Tazgo account. We'll send a link to set a new password."
                  : 'Enter the code we sent and choose a new password.'}
              </p>
            </div>
          </div>

          {phoneOtpEnabled && (step === 'MOBILE' || step === 'EMAIL') && (
            <div role="group" aria-label="Reset with" className="flex gap-1 p-1 rounded-full bg-surface-muted">
              {methodButton('MOBILE', 'Mobile', <Smartphone className="w-4 h-4" />)}
              {methodButton('EMAIL', 'Email', <Mail className="w-4 h-4" />)}
            </div>
          )}

          {/* The methods depend on the server's answer: don't show a form that would then switch. */}
          {!authFeaturesLoaded ? (
            <p className="py-6 text-center text-sm text-ink-muted" role="status">
              Loading…
            </p>
          ) : step === 'EMAIL' ? (
            <form onSubmit={handleEmailSubmit} noValidate className="space-y-5">
              <Input
                label="Account Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors({});
                }}
                leftIcon={<Mail className="w-4 h-4" />}
                error={errors.email}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={busy}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {busy ? 'Please wait...' : 'Send reset link'}
              </Button>
            </form>
          ) : step === 'MOBILE' ? (
            <form onSubmit={handleMobileSubmit} noValidate className="space-y-5">
              <Input
                label="Registered Mobile Number"
                name="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="e.g. 98765 43210"
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  setErrors({});
                }}
                leftIcon={<Smartphone className="w-4 h-4" />}
                error={errors.mobile}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={busy}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {busy ? 'Please wait...' : 'Send code'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
              <Input
                label="Mobile Number"
                name="mobile"
                type="tel"
                value={mobile}
                disabled
                leftIcon={<Smartphone className="w-4 h-4" />}
              />
              <Input
                label="SMS Code"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 8));
                  setErrors((p) => ({ ...p, code: undefined, form: undefined }));
                }}
                leftIcon={<KeyRound className="w-4 h-4" />}
                error={errors.code}
                autoFocus
                required
              />
              <AuthPasswordField
                label="New Password"
                name="newPassword"
                autoComplete="new-password"
                helperText={`At least ${PASSWORD_MIN} characters.`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: undefined, form: undefined }));
                }}
                error={errors.password}
                required
              />
              <AuthPasswordField
                label="Confirm New Password"
                name="confirmPassword"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setErrors((p) => ({ ...p, confirm: undefined, form: undefined }));
                }}
                error={errors.confirm}
                required
              />
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('MOBILE');
                    setErrors({});
                  }}
                  className="font-semibold text-ink-muted hover:text-ink cursor-pointer"
                >
                  Change number
                </button>
                <button
                  type="button"
                  disabled={resendIn > 0 || busy}
                  onClick={() => void sendCode()}
                  className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline disabled:text-ink-subtle disabled:no-underline cursor-pointer disabled:cursor-default"
                >
                  <RotateCcw className="w-3 h-3" />
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                </button>
              </div>
              {errors.form && (
              <p role="alert" className="rounded-xl border border-error-line bg-error-soft px-3 py-2.5 text-sm font-medium text-error-ink">
                {errors.form}
              </p>
            )}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={busy}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {busy ? 'Please wait...' : 'Set new password'}
              </Button>
            </form>
          )}

          {backToSignIn}
        </div>
      )}
    </AuthLayout>
  );
};
