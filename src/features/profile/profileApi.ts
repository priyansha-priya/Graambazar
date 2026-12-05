/**
 * Profile settings API. Name, email, mobile and password changes go through Better Auth
 * (authClient); the backend's /api/profile adds the summary, a first password and the photo.
 */
import { authClient, authErrorMessage } from '../../lib/authClient';

export interface ProfileSummary {
  name: string;
  /** Null for none (phone-only accounts have a hidden placeholder address). */
  email: string | null;
  emailVerified: boolean;
  /** While phone OTP is off, also a number saved without a code (phoneNumberVerified false). */
  phoneNumber: string | null;
  phoneNumberVerified: boolean;
  image: string | null;
  hasPassword: boolean;
  providers: string[];
}

export interface ProfileFeatures {
  /** False until an email provider is set up (production). */
  emailChange: boolean;
  /** False when the server has no Cloudinary account configured. */
  avatarUpload: boolean;
  /** Mobile numbers are verified by SMS code; false until an SMS provider is set up. */
  phoneOtp: boolean;
}

async function readError(response: Response, fallback: string): Promise<Error> {
  try {
    const data = (await response.json()) as { error?: string; code?: string };
    return new Error(authErrorMessage({ message: data.error, code: data.code }, fallback));
  } catch {
    return new Error(fallback);
  }
}

export async function fetchProfile(): Promise<{ profile: ProfileSummary; features: ProfileFeatures }> {
  const response = await fetch('/api/profile', { credentials: 'same-origin' });
  if (!response.ok) throw await readError(response, 'Unable to load your profile right now.');
  return response.json();
}

export async function updateName(name: string): Promise<void> {
  const { error } = await authClient.updateUser({ name: name.trim() });
  if (error) throw new Error(authErrorMessage(error, 'Unable to save your name right now.'));
}

/** Sends a confirmation link to the new address; the email changes once it is opened. */
export async function requestEmailChange(newEmail: string): Promise<void> {
  const { error } = await authClient.changeEmail({
    newEmail: newEmail.trim(),
    callbackURL: `${window.location.origin}/profile?email=changed`,
  });
  if (error) throw new Error(authErrorMessage(error, 'Unable to change your email right now.'));
}

export async function changePassword(currentPassword: string, newPassword: string, signOutOthers: boolean): Promise<void> {
  const { error } = await authClient.changePassword({
    currentPassword,
    newPassword,
    revokeOtherSessions: signOutOthers,
  });
  if (error) throw new Error(authErrorMessage(error, 'Unable to change your password right now.'));
}

/** First password for accounts without one (mobile OTP or Google sign-ups). */
export async function setFirstPassword(newPassword: string): Promise<void> {
  const response = await fetch('/api/profile/password', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newPassword }),
  });
  if (!response.ok) throw await readError(response, 'Unable to set your password right now.');
}

const AVATAR_SIDE = 512;

/**
 * Shrinks a picked photo in the browser (longest side 512 px, WebP or JPEG) so uploads stay
 * small on mobile data. The server stores a 256 × 256 crop.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a photo (JPEG, PNG or WebP).');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo could not be opened. Please choose a JPEG, PNG or WebP photo.');
  }
  const scale = Math.min(1, AVATAR_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This photo could not be prepared.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Browsers without WebP encoding return a PNG instead; use JPEG then.
  const webp = await toBlob('image/webp');
  const blob = webp && webp.type === 'image/webp' ? webp : await toBlob('image/jpeg');
  if (!blob) throw new Error('This photo could not be prepared.');
  return blob;
}

export async function uploadPhoto(photo: Blob): Promise<string> {
  const response = await fetch('/api/profile/avatar', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': photo.type },
    body: photo,
  });
  if (!response.ok) throw await readError(response, 'Could not save your photo. Please try again.');
  return ((await response.json()) as { image: string }).image;
}

export async function removePhoto(): Promise<void> {
  const response = await fetch('/api/profile/avatar', { method: 'DELETE', credentials: 'same-origin' });
  if (!response.ok) throw await readError(response, 'Could not remove your photo. Please try again.');
}
