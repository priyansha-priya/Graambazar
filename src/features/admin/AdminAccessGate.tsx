import React from 'react';
import { ArrowLeft, LogIn, ShieldAlert } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export interface AdminAccessGateProps {
  /** Who is signed in (email or phone), or null when signed out. */
  signedInAs: string | null;
  /** The signed-in admin account is suspended. */
  isSuspended?: boolean;
  onSignIn: () => void;
  onBackToShopping: () => void;
}

/** Shown in the admin portal to anyone who is not an active admin (no admin screens or data). */
export const AdminAccessGate: React.FC<AdminAccessGateProps> = ({
  signedInAs,
  isSuspended = false,
  onSignIn,
  onBackToShopping,
}) => {
  const title = isSuspended ? 'Your admin access is suspended' : 'Admins only';
  const message = isSuspended
    ? 'Ask a Super Admin to restore your access.'
    : signedInAs
    ? `You're signed in as ${signedInAs}, which is not an admin account. Sign in with a Tazgo admin account to open the admin portal.`
    : 'Sign in with a Tazgo admin account to open the admin portal.';

  return (
    <section
      aria-labelledby="admin-gate-title"
      className="mx-auto mt-6 max-w-lg rounded-2xl border border-line bg-card p-6 text-center shadow-xs"
    >
      <ShieldAlert className="mx-auto h-9 w-9 text-warning-ink" aria-hidden="true" />
      <h1 id="admin-gate-title" className="mt-3 text-lg font-bold text-ink">
        {title}
      </h1>
      <p className="mt-1 text-sm text-ink-muted break-words">{message}</p>
      <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:justify-center">
        <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={onBackToShopping}>
          Back to shopping
        </Button>
        <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />} onClick={onSignIn}>
          {signedInAs ? 'Switch account' : 'Sign in'}
        </Button>
      </div>
    </section>
  );
};
