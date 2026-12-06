import React, { FormEvent, useState } from 'react';
import { ArrowRight, Mail, Smartphone } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { toIndianE164 } from '../../lib/authClient';
import { AuthLayout } from './components/AuthLayout';
import { AuthPasswordField } from './components/AuthPasswordField';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { PhoneOtpForm } from './components/PhoneOtpForm';
import { AuthScreenType } from './types';

export interface LoginScreenProps {
  onChangeScreen: (screen: AuthScreenType) => void;
  onReturnToMarketplace: () => void;
  onAuthComplete: (message: string) => void;
}

type LoginMode = 'MOBILE' | 'EMAIL';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onChangeScreen,
  onReturnToMarketplace,
  onAuthComplete,
}) => {
  const { signInWithEmail, signInWithPhonePassword, phoneOtpEnabled, authFeaturesLoaded } = useAuth();
  const [chosenMode, setMode] = useState<LoginMode>('MOBILE');
  // No SMS provider yet (phone OTP off): email and Google only, no Mobile tab.
  const mode: LoginMode = phoneOtpEnabled ? chosenMode : 'EMAIL';
  // Mobile sign-in by SMS code (default) or by mobile number + password.
  const [mobileMethod, setMobileMethod] = useState<'OTP' | 'PASSWORD'>('OTP');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; mobile?: string; password?: string; form?: string }>({});

  const handleMobilePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!toIndianE164(mobile)) nextErrors.mobile = 'Please enter a valid 10-digit Indian mobile number.';
    if (!password) nextErrors.password = 'Please enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await signInWithPhonePassword(mobile, password, rememberMe);
      onAuthComplete('Welcome back to Tazgo!');
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Unable to sign in right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  const switchMobileMethod = (method: 'OTP' | 'PASSWORD') => (
    <button
      type="button"
      onClick={() => {
        setMobileMethod(method);
        setErrors({});
      }}
      className="w-full min-h-11 text-center text-sm font-semibold text-brand-ink hover:underline cursor-pointer"
    >
      {method === 'PASSWORD' ? 'Sign in with password instead' : 'Get an SMS code instead'}
    </button>
  );

  const rememberAndForgot = (
    <div className="flex items-center justify-between gap-3">
      <label className="inline-flex items-center gap-2.5 min-h-11 text-sm text-ink-muted cursor-pointer select-none">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="w-5 h-5 rounded border-line-strong accent-brand cursor-pointer"
        />
        <span>Remember me</span>
      </label>

      <button
        type="button"
        onClick={() => onChangeScreen('FORGOT_PASSWORD')}
        className="min-h-11 text-sm font-semibold text-brand-ink hover:underline cursor-pointer shrink-0"
      >
        Forgot password?
      </button>
    </div>
  );

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await signInWithEmail(email, password, rememberMe);
      onAuthComplete('Welcome back to Tazgo!');
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Unable to sign in right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  const modeButton = (value: LoginMode, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => {
        setMode(value);
        setErrors({});
      }}
      role="tab"
      aria-selected={mode === value}
      className={`flex-1 h-11 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
        mode === value ? 'bg-card text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <AuthLayout
      activeScreen="LOGIN"
      editorialHeading="Groceries in minutes. Meals from kitchens near you."
      editorialSubtext="Daily essentials and food from shops that deliver to your address, with clear prices and cash on delivery."
      onChangeScreen={onChangeScreen}
      onReturnToMarketplace={onReturnToMarketplace}
    >
      <div className="space-y-5">
        <div className="space-y-1 text-left">
          <h1 className="auth-display text-2xl font-extrabold text-ink tracking-tight leading-tight">Sign in</h1>
          <p className="text-sm text-ink-muted">
            {phoneOtpEnabled ? 'Use Google, your mobile number or your email.' : 'Use Google or your email.'}
          </p>
        </div>

        <GoogleSignInButton />

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-line" />
          <span className="px-3 text-xs text-ink-subtle">or</span>
          <div className="flex-grow border-t border-line" />
        </div>

        {phoneOtpEnabled && (
          <div role="tablist" aria-label="Sign in with" className="flex gap-1 p-1 rounded-full bg-surface-muted">
            {modeButton('MOBILE', 'Mobile', <Smartphone className="w-4 h-4" />)}
            {modeButton('EMAIL', 'Email', <Mail className="w-4 h-4" />)}
          </div>
        )}

        {/* The methods depend on the server's answer: don't show a form that would then switch. */}
        {!authFeaturesLoaded ? (
          <div className="min-h-[296px] flex items-center justify-center text-sm text-ink-muted" role="status">
            Loading sign-in options…
          </div>
        ) : mode === 'MOBILE' && mobileMethod === 'OTP' ? (
          <div className="space-y-4">
            <PhoneOtpForm
              purpose="signIn"
              verifyLabel="Verify & Sign In"
              onVerified={() => onAuthComplete('Welcome to Tazgo!')}
            />
            {switchMobileMethod('PASSWORD')}
          </div>
        ) : mode === 'MOBILE' ? (
          <form onSubmit={handleMobilePasswordSubmit} noValidate className="space-y-4">
            <Input
              label="Mobile number"
              name="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="e.g. 98765 43210"
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                if (errors.mobile || errors.form) setErrors((prev) => ({ ...prev, mobile: undefined, form: undefined }));
              }}
              leftIcon={<Smartphone className="w-4 h-4" />}
              error={errors.mobile}
              required
            />
            <AuthPasswordField
              label="Password"
              name="password"
              autoComplete="current-password"
              enterKeyHint="go"
              placeholder="Your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password || errors.form) setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
              }}
              error={errors.password}
              required
            />
            {rememberAndForgot}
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
              isLoading={submitting}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign in
            </Button>
            {switchMobileMethod('OTP')}
          </form>
        ) : (
          <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email || errors.form) setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
              }}
              leftIcon={<Mail className="w-4 h-4" />}
              error={errors.email}
              required
            />

            <AuthPasswordField
              label="Password"
              name="password"
              autoComplete="current-password"
              enterKeyHint="go"
              placeholder="Your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password || errors.form) setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
              }}
              error={errors.password}
              required
            />

            {rememberAndForgot}

            {errors.form && (
              <p role="alert" className="rounded-xl border border-error-line bg-error-soft px-3 py-2.5 text-sm font-medium text-error-ink">
                {errors.form}
              </p>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={submitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign in
              </Button>
            </div>
          </form>
        )}

        {/* Bottom Switch Link */}
        <div className="pt-4 border-t border-line text-center">
          <p className="text-sm text-ink-muted">
            New to Tazgo?{' '}
            <button
              type="button"
              onClick={() => onChangeScreen('SIGNUP')}
              className="min-h-11 px-1 font-semibold text-brand-ink hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};
