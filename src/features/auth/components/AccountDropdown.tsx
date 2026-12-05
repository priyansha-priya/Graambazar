import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Store,
  UserCog,
  UserPlus,
} from 'lucide-react';
import { AuthAccountSummary, AuthScreenType } from '../types';

export interface AccountDropdownProps {
  account: AuthAccountSummary;
  onOpenAuthScreen: (screen: AuthScreenType) => void;
  onRequestLogout: () => void;
  /** Opens the profile & account settings page (signed-in users). */
  onOpenProfile: () => void;
  /** Opens partner registration; absent for accounts that already have a store. */
  onBecomePartner?: () => void;
}

/** The user's photo when they have one, otherwise their initials. */
const AccountAvatar: React.FC<{ account: AuthAccountSummary; className: string; tone: string }> = ({
  account,
  className,
  tone,
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (account.imageUrl && account.imageUrl !== failedUrl) {
    return (
      <img
        src={account.imageUrl}
        alt=""
        onError={() => setFailedUrl(account.imageUrl)}
        className={`${className} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <span className={`${className} rounded-full flex items-center justify-center font-bold shrink-0 ${tone}`}>
      {account.initials}
    </span>
  );
};

export const AccountDropdown: React.FC<AccountDropdownProps> = ({
  account,
  onOpenAuthScreen,
  onRequestLogout,
  onOpenProfile,
  onBecomePartner,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const avatarTone =
    account.portal === 'ADMIN'
      ? 'bg-indigo-950 text-white'
      : account.portal === 'SELLER'
      ? 'bg-inverse text-on-inverse'
      : 'bg-brand text-white';

  const handleNavigate = (screen: AuthScreenType) => {
    setIsOpen(false);
    onOpenAuthScreen(screen);
  };

  const handleLogoutClick = () => {
    setIsOpen(false);
    onRequestLogout();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Account Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Open account menu"
        className={`flex items-center gap-2 pl-1.5 pr-1.5 sm:pr-2.5 py-1 rounded-full border transition-all cursor-pointer ${
          isOpen
            ? 'bg-page border-brand ring-2 ring-brand-soft-line'
            : 'bg-card border-line hover:bg-page hover:border-line-strong'
        }`}
      >
        <AccountAvatar account={account} className="w-7 h-7 text-[11px] tracking-tight" tone={avatarTone} />

        <span className="hidden xl:flex flex-col items-start text-left leading-tight max-w-[110px]">
          <span className="text-xs font-semibold text-ink truncate w-full">
            {account.name}
          </span>
          {account.roleLabel && (
            <span className="text-[10px] text-ink-muted truncate w-full">
              {account.roleLabel}
            </span>
          )}
        </span>

        {/* Hidden on phones so the seller / admin header fits; the avatar still opens the menu. */}
        <ChevronDown
          className={`hidden sm:block w-3.5 h-3.5 text-ink-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-brand-ink' : ''
          }`}
        />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          role="menu"
          aria-label="Account options"
          className="auth-surface absolute right-0 mt-2 w-72 bg-card border border-line rounded-2xl shadow-xl overflow-hidden z-50 animate-fade-in"
        >
          {/* User Identity Header */}
          <div className="px-4 py-3.5 bg-page border-b border-line">
            <div className="flex items-center gap-3">
              <AccountAvatar account={account} className="w-10 h-10 text-xs" tone={avatarTone} />
              <div className="min-w-0 flex-1 text-left">
                <p className="text-sm font-bold text-ink truncate">
                  {account.name}
                </p>
                <p className="text-xs text-ink-muted truncate">
                  {account.identifier}
                </p>
              </div>
            </div>

            {(account.roleLabel || account.locationLabel) && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
              {account.roleLabel && (
                <span className="font-semibold text-brand-ink">
                  {account.roleLabel}
                </span>
              )}
              {account.locationLabel && (
                <>
                  {account.roleLabel && <span aria-hidden="true">&middot;</span>}
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-brand-ink shrink-0" />
                    <span className="truncate">{account.locationLabel}</span>
                  </span>
                </>
              )}
            </div>
            )}
          </div>

          {account.isSignedIn ? (
            /* Signed in: account settings and signing out. */
            <div className="p-1.5 border-t border-line">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  onOpenProfile();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
              >
                <UserCog className="w-4 h-4 text-ink-muted" />
                <span>Profile &amp; settings</span>
              </button>
              {onBecomePartner && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onBecomePartner();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
                >
                  <Store className="w-4 h-4 text-ink-muted" />
                  <span>Become a partner</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={handleLogoutClick}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-error hover:bg-error-soft transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-error" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            /* Guest: sign in, create an account or recover a password. */
            <div className="p-1.5 border-t border-line">
            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('LOGIN')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-ink-muted" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('SIGNUP')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-ink-muted" />
              <span>Create Account</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('FORGOT_PASSWORD')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-ink-muted" />
              <span>Forgot Password</span>
            </button>
            {onBecomePartner && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  onBecomePartner();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium text-ink hover:bg-page hover:text-brand-ink transition-colors cursor-pointer"
              >
                <Store className="w-4 h-4 text-ink-muted" />
                <span>Become a partner</span>
              </button>
            )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
