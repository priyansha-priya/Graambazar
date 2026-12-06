import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from './components/AuthLayout';
import { PhoneOtpForm } from './components/PhoneOtpForm';
import { AuthScreenType } from './types';

export interface VerifyPhoneScreenProps {
  onChangeScreen: (screen: AuthScreenType) => void;
  onReturnToMarketplace: () => void;
  onAuthComplete: (message: string) => void;
}

/**
 * Shown after email or Google sign-in when the account has no verified mobile number yet.
 * Orders and other account features need one, so the API refuses them until this is done.
 */
export const VerifyPhoneScreen: React.FC<VerifyPhoneScreenProps> = ({
  onChangeScreen,
  onReturnToMarketplace,
  onAuthComplete,
}) => {
  const { authUser, signOutUser } = useAuth();

  return (
    <AuthLayout
      activeScreen="VERIFY_PHONE"
      editorialEyebrow="Instant Delivery · Food & Restaurants"
      editorialHeading="Shops reach you on your mobile."
      editorialSubtext="Your number is used for order updates and delivery calls from your stores and restaurants."
      onChangeScreen={onChangeScreen}
      onReturnToMarketplace={onReturnToMarketplace}
    >
      <div className="space-y-6">
        <div className="space-y-2 text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            One last step
          </p>
          <h1 className="auth-display text-2xl sm:text-[1.75rem] font-extrabold text-ink tracking-tight leading-tight">
            Verify your mobile number
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            {authUser?.email ? (
              <>
                Signed in as <span className="font-semibold text-ink">{authUser.email}</span>.{' '}
              </>
            ) : null}
            Add your mobile number to place orders and manage your account.
          </p>
        </div>

        <PhoneOtpForm
          verifyLabel="Verify Mobile Number"
          onVerified={() => onAuthComplete('Mobile number verified. Welcome to Tazgo!')}
        />

        <div className="pt-5 border-t border-line flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={onReturnToMarketplace}
            className="min-h-11 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer"
          >
            Do this later
          </button>
          <button
            type="button"
            onClick={() => {
              void signOutUser();
              onChangeScreen('LOGIN');
            }}
            className="min-h-11 text-sm font-semibold text-brand-ink hover:underline cursor-pointer"
          >
            Use a different account
          </button>
        </div>
      </div>
    </AuthLayout>
  );
};
