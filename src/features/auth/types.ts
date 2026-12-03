export type AuthScreenType =
  | 'LOGIN'
  | 'SIGNUP'
  | 'FORGOT_PASSWORD'
  | 'RESET_PASSWORD'
  | 'VERIFY_PHONE';

export interface AuthAccountSummary {
  /** False for a guest: the menu then offers sign in / sign up instead of sign out. */
  isSignedIn: boolean;
  name: string;
  identifier: string;
  /** The signed-in user's role in this portal; null for a guest, who has none. */
  roleLabel: string | null;
  /** Profile photo of the signed-in user, when they have one. */
  imageUrl: string | null;
  /** Shown only when there is a location; never a made-up default. */
  locationLabel: string | null;
  initials: string;
  portal: 'CUSTOMER' | 'SELLER' | 'ADMIN';
}
