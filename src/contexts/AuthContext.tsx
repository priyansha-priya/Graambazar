import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authClient, authErrorMessage, toIndianE164 } from '../lib/authClient';
import { useQueryClient } from '@tanstack/react-query';
import { forgetPushTokenOnSignOut, syncPushToken } from '../lib/push';

/** App user from GET /api/auth/me (public.users + role). */
export interface DbUserProfile {
  id: string;
  /** Better Auth user id. */
  uid: string;
  email: string | null;
  displayName: string;
  phone: string;
  role: string;
  activeVillageCode: string | null;
}

/** The signed-in Better Auth identity (exists before the phone number is verified). */
export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  /** Profile photo URL (Cloudinary), or null. */
  image: string | null;
}

interface AuthContextValue {
  authUser: AuthUser | null;
  dbProfile: DbUserProfile | null;
  /** Signed in, but no verified phone yet: the API refuses protected requests until then. */
  needsPhoneVerification: boolean;
  /**
   * Mobile OTP (sign-in, verifying a number, reset by mobile) is on, from GET /api/auth/features.
   * False until the server says otherwise: there is no SMS provider yet (PHONE_OTP_ENABLED).
   */
  phoneOtpEnabled: boolean;
  /** GET /api/auth/features has answered (or failed), so phoneOtpEnabled is final. */
  authFeaturesLoaded: boolean;
  /** While phone OTP is off: saves a mobile number to the account without a code. */
  savePhoneNumber: (mobile: string) => Promise<void>;
  authLoading: boolean;
  /** Redirects to Google; the page reloads signed in. */
  /** Google sign-in; comes back to `returnPath` (default: the current page). */
  signInWithGoogle: (returnPath?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  /** Mobile number + password (for accounts that have set a password). */
  signInWithPhonePassword: (mobile: string, password: string, rememberMe?: boolean) => Promise<void>;
  /** Forgot password by mobile: sends an SMS code (always succeeds for valid numbers). */
  requestPhonePasswordReset: (mobile: string) => Promise<void>;
  /** Sets a new password with the SMS code from requestPhonePasswordReset. */
  resetPhonePassword: (mobile: string, code: string, newPassword: string) => Promise<void>;
  /** Forgot password by email: emails a link back to /reset-password (same reply for unknown addresses). */
  requestEmailPasswordReset: (email: string) => Promise<void>;
  /** Sets a new password with the token from the emailed link. */
  resetPasswordWithToken: (token: string, newPassword: string) => Promise<void>;
  /** Sends an SMS code to a 10-digit Indian mobile number. */
  sendPhoneOtp: (mobile: string) => Promise<void>;
  /**
   * Checks the SMS code. Signed out: signs in (creating the account on first use).
   * Signed in: adds the verified number to the current account.
   */
  /**
   * Checks the SMS code. `signIn`: sign in as the number's account (switching account if someone
   * is signed in). Otherwise a signed-in user gets the number added to their own account.
   */
  verifyPhoneOtp: (mobile: string, code: string, options?: { signIn?: boolean }) => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  /** Reloads the session (name, email, photo) and the app profile after a settings change. */
  reloadAccount: () => Promise<void>;
  /** Headers for API calls. The session cookie is sent automatically; null when signed out. */
  getAuthHeaders: () => Promise<Record<string, string> | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Better Auth's placeholder address for phone-only accounts is not shown to users. */
const visibleEmail = (email: string | null | undefined) =>
  email && !email.endsWith('@phone.grambazaar.local') ? email : null;

function requireMobile(mobile: string): string {
  const phone = toIndianE164(mobile);
  if (!phone) throw new Error('Please enter a valid 10-digit Indian mobile number.');
  return phone;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const queryClient = useQueryClient();
  const [dbProfile, setDbProfile] = useState<DbUserProfile | null>(null);
  const [needsPhoneVerification, setNeedsPhoneVerification] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  /** The session whose profile has been asked for, so a new sign-in counts as loading until then. */
  const [profileFor, setProfileFor] = useState<string | null>(null);
  const [phoneOtpEnabled, setPhoneOtpEnabled] = useState(false);
  const [authFeaturesLoaded, setAuthFeaturesLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/features')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { phoneOtp?: boolean } | null) => {
        if (!cancelled && data) setPhoneOtpEnabled(data.phoneOtp === true);
      })
      .catch(() => {
        // Keep mobile OTP hidden when the server can't be asked.
      })
      .finally(() => {
        if (!cancelled) setAuthFeaturesLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sessionUser = session?.user ?? null;
  // One object per real change: screens and contexts load data whenever `authUser` changes, so a
  // new object on every render (profile load, session refetch on focus) made them fetch again.
  const userId = sessionUser?.id ?? null;
  const userEmail = visibleEmail(sessionUser?.email);
  const userName = sessionUser?.name || null;
  const userPhone = (sessionUser as { phoneNumber?: string | null } | null)?.phoneNumber ?? null;
  const userImage = sessionUser?.image ?? null;
  const authUser: AuthUser | null = useMemo(
    () =>
      userId
        ? { uid: userId, email: userEmail, displayName: userName, phoneNumber: userPhone, image: userImage }
        : null,
    [userId, userEmail, userName, userPhone, userImage]
  );
  const sessionKey = sessionUser
    ? `${sessionUser.id}:${(sessionUser as { phoneNumberVerified?: boolean | null }).phoneNumberVerified ?? false}`
    : null;

  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = (await response.json()) as {
          user: DbUserProfile | null;
          needsPhoneVerification: boolean;
        };
        setDbProfile(data.user);
        setNeedsPhoneVerification(data.needsPhoneVerification);
      } else {
        setDbProfile(null);
        setNeedsPhoneVerification(false);
      }
    } catch {
      // Keep the UI usable if the profile sync is momentarily unavailable
    } finally {
      setProfileLoading(false);
    }
  }, []);

  // Load the app profile whenever the signed-in user (or their phone status) changes.
  useEffect(() => {
    if (sessionKey) {
      void refreshProfile().then(() => setProfileFor(sessionKey));
    } else {
      setDbProfile(null);
      setNeedsPhoneVerification(false);
      setProfileFor(null);
    }
  }, [sessionKey, refreshProfile]);

  const signInWithGoogle = useCallback(async (returnPath?: string) => {
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: returnPath ? `${window.location.origin}${returnPath}` : window.location.href,
    });
    if (error) throw new Error(authErrorMessage(error, 'Google sign-in is not available right now.'));
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string, rememberMe = true) => {
    const { error } = await authClient.signIn.email({ email: email.trim(), password, rememberMe });
    if (error) throw new Error(authErrorMessage(error, 'Unable to sign in right now.'));
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
    });
    if (error) throw new Error(authErrorMessage(error, 'Unable to create your account right now.'));
  }, []);

  const signInWithPhonePassword = useCallback(async (mobile: string, password: string, rememberMe = true) => {
    const { error } = await authClient.signIn.phoneNumber({
      phoneNumber: requireMobile(mobile),
      password,
      rememberMe,
    });
    if (error) throw new Error(authErrorMessage(error, 'Unable to sign in right now.'));
  }, []);

  const requestPhonePasswordReset = useCallback(async (mobile: string) => {
    const { error } = await authClient.phoneNumber.requestPasswordReset({ phoneNumber: requireMobile(mobile) });
    if (error) throw new Error(authErrorMessage(error, 'Unable to send the code right now.'));
  }, []);

  const resetPhonePassword = useCallback(async (mobile: string, code: string, newPassword: string) => {
    const { error } = await authClient.phoneNumber.resetPassword({
      phoneNumber: requireMobile(mobile),
      otp: code.trim(),
      newPassword,
    });
    if (error) throw new Error(authErrorMessage(error, 'Unable to reset your password right now.'));
  }, []);

  const requestEmailPasswordReset = useCallback(async (email: string) => {
    const { error } = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(authErrorMessage(error, 'Unable to send the email right now.'));
  }, []);

  const resetPasswordWithToken = useCallback(async (token: string, newPassword: string) => {
    const { error } = await authClient.resetPassword({ token, newPassword });
    if (error) throw new Error(authErrorMessage(error, 'Unable to reset your password right now.'));
  }, []);

  const sendPhoneOtp = useCallback(async (mobile: string) => {
    const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber: requireMobile(mobile) });
    if (error) throw new Error(authErrorMessage(error, 'Unable to send the code right now.'));
  }, []);

  const verifyPhoneOtp = useCallback(
    async (mobile: string, code: string, options?: { signIn?: boolean }) => {
      const { error } = await authClient.phoneNumber.verify({
        phoneNumber: requireMobile(mobile),
        code: code.trim(),
        updatePhoneNumber: !options?.signIn && Boolean(sessionUser),
      });
      if (error) throw new Error(authErrorMessage(error, 'Unable to verify the code right now.'));
      await refreshProfile();
    },
    [sessionUser, refreshProfile]
  );

  const reloadAccount = useCallback(async () => {
    authClient.$store.notify('$sessionSignal');
    await refreshProfile();
  }, [refreshProfile]);

  const savePhoneNumber = useCallback(
    async (mobile: string) => {
      const response = await fetch('/api/profile/phone', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: requireMobile(mobile) }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || 'Unable to save your mobile number right now.');
      }
      await reloadAccount();
    },
    [reloadAccount]
  );

  const signOutUser = useCallback(async () => {
    // While the session still exists: this browser stops getting the account's notifications.
    await forgetPushTokenOnSignOut();
    await authClient.signOut();
    setDbProfile(null);
    setNeedsPhoneVerification(false);
  }, []);

  // Once the session ends (sign-out or expiry), drop every cached server answer so the next
  // account starts clean. After a phone is verified, the user's own data is fetched again (it
  // was refused with 403 before).
  const cacheUser = useRef({ userId, needsPhoneVerification });
  useEffect(() => {
    const prev = cacheUser.current;
    cacheUser.current = { userId, needsPhoneVerification };
    if (prev.userId && prev.userId !== userId) queryClient.clear();
    else if (userId && prev.needsPhoneVerification && !needsPhoneVerification) {
      void queryClient.invalidateQueries({ queryKey: ['me', userId] });
    }
  }, [userId, needsPhoneVerification, queryClient]);

  // Signed in on a browser that already allows notifications: register it for this account.
  const hasAppProfile = Boolean(dbProfile);
  useEffect(() => {
    if (userId && hasAppProfile) void syncPushToken();
  }, [userId, hasAppProfile]);

  // New function only when the account or its phone verification changes, so screens that load
  // on it reload after a mobile number is verified, but not on every session refetch.
  const getAuthHeaders = useCallback(async (): Promise<Record<string, string> | null> => {
    if (!sessionKey) return null;
    return { 'Content-Type': 'application/json' };
  }, [sessionKey]);

  return (
    <AuthContext.Provider
      value={{
        authUser,
        dbProfile,
        needsPhoneVerification,
        phoneOtpEnabled,
        authFeaturesLoaded,
        savePhoneNumber,
        authLoading: isPending || profileLoading || profileFor !== sessionKey,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInWithPhonePassword,
        requestPhonePasswordReset,
        resetPhonePassword,
        requestEmailPasswordReset,
        resetPasswordWithToken,
        sendPhoneOtp,
        verifyPhoneOtp,
        signOutUser,
        refreshProfile,
        reloadAccount,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
