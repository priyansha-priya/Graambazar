import React, { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from './components/AuthLayout';
import { AuthPasswordField } from './components/AuthPasswordField';
import { AuthScreenType } from './types';

export interface ResetPasswordScreenProps {
  onChangeScreen: (screen: AuthScreenType) => void;
  onReturnToMarketplace: () => void;
}

/** The reset token the emailed link brought back (/reset-password?token=…, or ?error=…). */
function readResetToken(): string | null {
  const params = new URLSearchParams(window.location.search);
  if (params.has('error')) return null;
  return params.get('token');
}

/**
 * Removes the token from the address bar once it is in state. Keeps history.state, which the
 * router uses (its own location keeps the old query; nothing reads it).
 */
function clearResetParams() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('token') && !params.has('error')) return;
  ['token', 'error'].forEach((key) => params.delete(key));
  const query = params.toString();
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
}

export const ResetPasswordScreen: React.FC<ResetPasswordScreenProps> = ({
  onChangeScreen,
  onReturnToMarketplace,
}) => {
  const { resetPasswordWithToken } = useAuth();
  const [token] = useState(readResetToken);
  useEffect(clearResetParams, []);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [isResetComplete, setIsResetComplete] = useState(false);

  const hasMinLength = newPassword.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { newPassword?: string; confirmPassword?: string } = {};

    if (!newPassword) {
      nextErrors.newPassword = 'Please enter a new password.';
    } else if (!hasMinLength) {
      nextErrors.newPassword = 'Password must be at least 8 characters long.';
    } else if (newPassword.length > 128) {
      nextErrors.newPassword = 'Password can be at most 128 characters.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    if (!token) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await resetPasswordWithToken(token, newPassword);
      setIsResetComplete(true);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Unable to reset your password right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const rules = [
    { label: 'At least 8 characters', met: hasMinLength },
    { label: 'Passwords match', met: passwordsMatch },
  ];

  return (
    <AuthLayout
      activeScreen="RESET_PASSWORD"
      editorialEyebrow="Account Security"
      editorialHeading="Set a fresh password and shop with peace of mind."
      editorialSubtext="A strong password keeps your orders and saved addresses safe."
      onChangeScreen={onChangeScreen}
      onReturnToMarketplace={onReturnToMarketplace}
    >
      {isResetComplete ? (
        <div className="space-y-6 py-2 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-brand-soft text-brand-ink flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
              All Set
            </p>
            <h1 className="auth-display text-2xl font-extrabold text-ink tracking-tight">
              Password updated successfully
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm mx-auto">
              Your Tazgo password has been changed. You can now sign in with your new credentials.
            </p>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => onChangeScreen('LOGIN')}
            >
              Sign In to Tazgo
            </Button>
          </div>
        </div>
      ) : !token ? (
        <div className="space-y-6 py-2 text-center">
          <div className="w-14 h-14 rounded-full bg-warning-soft text-warning flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="auth-display text-2xl font-extrabold text-ink tracking-tight">
              This link has expired
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm mx-auto">
              Password reset links work once, for one hour. Request a new one from Forgot Password.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            rightIcon={<ArrowRight className="w-4 h-4" />}
            onClick={() => onChangeScreen('FORGOT_PASSWORD')}
          >
            Get a new link
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-3 text-left">
            <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand-ink flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <h1 className="auth-display text-2xl sm:text-[1.75rem] font-extrabold text-ink tracking-tight leading-tight">
                Create a new password
              </h1>
              <p className="text-sm text-ink-muted leading-relaxed">
                Enter your new password below. Make sure it&apos;s easy for you to remember and hard for others to guess.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <AuthPasswordField
              label="New Password"
              name="resetNewPassword"
              autoComplete="new-password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errors.newPassword) {
                  setErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              error={errors.newPassword}
              required
            />

            <AuthPasswordField
              label="Confirm New Password"
              name="resetConfirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              error={errors.confirmPassword}
              required
            />

            {/* Clean Unboxed Password Checklist */}
            <ul
              aria-label="Password requirements"
              className="space-y-1.5 pt-1 text-xs"
            >
              {rules.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-center gap-2 transition-colors ${
                    rule.met ? 'text-success font-medium' : 'text-ink-muted'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      rule.met
                        ? 'bg-success-soft text-success-ink'
                        : 'bg-surface-muted text-ink-subtle'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>

            {formError && (
              <p role="alert" className="rounded-xl border border-error-line bg-error-soft px-3 py-2.5 text-sm font-medium text-error-ink">
                {formError}
              </p>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={submitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {submitting ? 'Please wait...' : 'Reset Password'}
              </Button>
            </div>
          </form>

          {/* Back to Login */}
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
        </div>
      )}
    </AuthLayout>
  );
};
