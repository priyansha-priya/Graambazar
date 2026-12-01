import React, { FormEvent, useState } from 'react';
import { ArrowRight, Mail, Smartphone } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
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
  const { signInWithEmail } = useAuth();
  const [mode, setMode] = useState<LoginMode>('MOBILE');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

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
      className={`flex-1 h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
        mode === value ? 'bg-card text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
      }`}
      aria-pressed={mode === value}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <AuthLayout
      activeScreen="LOGIN"
      visualVariant="marketplace"
      editorialEyebrow="Village Food & Grocery Marketplace"
      editorialHeading="Fresh groceries & homestyle meals, straight from your village."
      editorialSubtext="Connect with trusted nearby kirana stores, dhabas, and village kitchens with transparent prices and doorstep delivery."
      onChangeScreen={onChangeScreen}
      onReturnToMarketplace={onReturnToMarketplace}
    >
      <div className="space-y-6">
        {/* Card Header */}
        <div className="space-y-2 text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Welcome Back
          </p>
          <h1 className="auth-display text-2xl sm:text-[1.75rem] font-extrabold text-ink tracking-tight leading-tight">
            Sign in to Tazgo
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Use your mobile number or email to continue shopping from your nearby village stores.
          </p>
        </div>

        <GoogleSignInButton />

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-line" />
          <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            or sign in with mobile / email
          </span>
          <div className="flex-grow border-t border-line" />
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-surface-muted">
          {modeButton('MOBILE', 'Mobile OTP', <Smartphone className="w-3.5 h-3.5" />)}
          {modeButton('EMAIL', 'Email & Password', <Mail className="w-3.5 h-3.5" />)}
        </div>

        {mode === 'MOBILE' ? (
          <PhoneOtpForm
            verifyLabel="Verify & Sign In"
            onVerified={() => onAuthComplete('Welcome to Tazgo!')}
          />
        ) : (
          <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
            <Input
              label="Email Address"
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
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password || errors.form) setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
              }}
              error={errors.password}
              required
            />

            {/* Remember Me & Forgot Password Row */}
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-line-strong text-brand-ink accent-brand cursor-pointer"
                />
                <span>Remember me on this device</span>
              </label>

              <button
                type="button"
                onClick={() => onChangeScreen('FORGOT_PASSWORD')}
                className="text-xs font-semibold text-brand-ink hover:text-brand-ink hover:underline transition-colors cursor-pointer shrink-0"
              >
                Forgot Password?
              </button>
            </div>

            {errors.form && <p className="text-xs font-medium text-error">{errors.form}</p>}

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={submitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </div>
          </form>
        )}

        {/* Bottom Switch Link */}
        <div className="pt-5 border-t border-line text-center">
          <p className="text-sm text-ink-muted">
            New to Tazgo?{' '}
            <button
              type="button"
              onClick={() => onChangeScreen('SIGNUP')}
              className="font-semibold text-brand-ink hover:text-brand-ink hover:underline transition-colors cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};
