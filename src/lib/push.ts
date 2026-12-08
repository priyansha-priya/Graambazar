/**
 * Push notifications with Firebase Cloud Messaging. Firebase is used only for push; login stays
 * Better Auth. The Firebase SDK loads only when push is used, so the main bundle doesn't grow.
 *
 * Flow: the user taps "Turn on" (never on page load) → browser permission → service worker
 * (public/firebase-messaging-sw.js) → FCM token → POST /api/push/tokens. The server sends
 * data-only messages { title, body, url, tag }; the worker shows them when no Tazgo tab is in
 * front, and an open tab gets them through `onForegroundPush` (shown as a toast).
 *
 * localStorage keeps only non-secret settings: the user turned push off, when the "turn on" card
 * was last dismissed, and the notification language (en / hi). The token itself stays in Firebase's own storage.
 */
import { apiSend } from './api';

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};
const vapidKey = env.VITE_FIREBASE_VAPID_KEY as string | undefined;

/** All five public Firebase values are set in the build. */
export const pushConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId && firebaseConfig.appId && vapidKey
);

const OFF_KEY = 'tazgo.pushOff';
const DISMISSED_KEY = 'tazgo.pushPromptDismissedAt';
const DISMISS_DAYS = 30;
const LANGUAGE_KEY = 'tazgo.pushLanguage';

export type PushLanguage = 'en' | 'hi';

/** This device's notification language: the saved choice, else Hindi for a Hindi browser. */
export function pushLanguage(): PushLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch { /* private mode: fall back to the browser language */ }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('hi') ? 'hi' : 'en';
}

/** The browser can do web push at all (secure page, service worker, Push API, notifications). */
export function browserSupportsPush(): boolean {
  return typeof window !== 'undefined'
    && window.isSecureContext
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window;
}

/** iPhone / iPad Safari only allows push for a site added to the Home Screen. */
export function needsHomeScreenInstall(): boolean {
  if (typeof window === 'undefined') return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return browserSupportsPush() ? Notification.permission : 'unsupported';
}

export function pushTurnedOffByUser(): boolean {
  try { return localStorage.getItem(OFF_KEY) === '1'; } catch { return false; }
}

export function promptRecentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY) || 0);
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function dismissPushPrompt(): void {
  try { localStorage.setItem(DISMISSED_KEY, String(Date.now())); } catch { /* private mode: ask again next time */ }
}

function setTurnedOff(off: boolean) {
  try {
    if (off) localStorage.setItem(OFF_KEY, '1');
    else localStorage.removeItem(OFF_KEY);
  } catch { /* private mode */ }
}

// ---------------------------------------------------------------------------
// Firebase (lazy)
// ---------------------------------------------------------------------------

type MessagingModule = typeof import('firebase/messaging');
let ready: Promise<{ fm: MessagingModule; messaging: import('firebase/messaging').Messaging; registration: ServiceWorkerRegistration }> | null = null;

function loadMessaging() {
  if (!ready) {
    ready = (async () => {
      if (!pushConfigured || !browserSupportsPush()) throw new Error('Notifications are not available in this browser.');
      const [fa, fm] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
      if (!(await fm.isSupported())) throw new Error('Notifications are not available in this browser.');
      const query = new URLSearchParams(firebaseConfig as Record<string, string>).toString();
      const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`);
      const app = fa.getApps()[0] ?? fa.initializeApp(firebaseConfig);
      return { fm, messaging: fm.getMessaging(app), registration };
    })();
    ready.catch(() => { ready = null; });
  }
  return ready;
}

async function currentToken(): Promise<string> {
  const { fm, messaging, registration } = await loadMessaging();
  return fm.getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
}

// ---------------------------------------------------------------------------
// Public actions
// ---------------------------------------------------------------------------

/**
 * Asks for permission (call only from a tap) and registers this browser for the signed-in user.
 * Returns the browser's answer.
 */
export async function enablePush(): Promise<NotificationPermission> {
  if (!browserSupportsPush()) throw new Error('Notifications are not available in this browser.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission;
  const token = await currentToken();
  await apiSend('/api/push/tokens', 'POST', { token, language: pushLanguage() }, 'Unable to turn on notifications right now.');
  setTurnedOff(false);
  return permission;
}

/** Turns push off for this browser (Profile switch): the server forgets the token, Firebase deletes it. */
export async function disablePush(): Promise<void> {
  if (notificationPermission() === 'granted') {
    const { fm, messaging } = await loadMessaging();
    const token = await currentToken();
    // Marked off only once the server forgot the token, so a failed call can be tried again.
    await apiSend('/api/push/tokens', 'DELETE', { token }, 'Unable to turn off notifications right now.');
    await fm.deleteToken(messaging).catch(() => undefined);
  }
  setTurnedOff(true);
}

/**
 * After sign-in: re-registers this browser for the account when permission was already given
 * (and the user didn't turn it off). Never asks for permission. Errors are ignored.
 */
export async function syncPushToken(): Promise<void> {
  if (!pushConfigured || pushTurnedOffByUser() || notificationPermission() !== 'granted') return;
  try {
    const token = await currentToken();
    await apiSend('/api/push/tokens', 'POST', { token, language: pushLanguage() });
  } catch { /* the next sign-in tries again */ }
}

/**
 * Profile: the language this device's notifications come in. Saved here, and sent with the token
 * when notifications are on (an error leaves the old choice in place).
 */
export async function setPushLanguage(language: PushLanguage): Promise<void> {
  if (pushConfigured && !pushTurnedOffByUser() && notificationPermission() === 'granted') {
    const token = await currentToken();
    await apiSend('/api/push/tokens', 'POST', { token, language }, 'Unable to change the language right now.');
  }
  try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* private mode: this visit only */ }
}

/** Before sign-out: this browser stops getting the account's pushes. Best effort, at most 2 s. */
export async function forgetPushTokenOnSignOut(): Promise<void> {
  if (!pushConfigured || pushTurnedOffByUser() || notificationPermission() !== 'granted' || !ready) return;
  const work = (async () => {
    const token = await currentToken();
    await apiSend('/api/push/tokens', 'DELETE', { token });
  })().catch(() => undefined);
  await Promise.race([work, new Promise((resolve) => setTimeout(resolve, 2000))]);
}

/** A page path of this site, else '/'. '//other.site' and '/\other.site' are other origins. */
export const sameSitePath = (url: string | undefined) => (url && /^\/(?![/\\])/.test(url) ? url : '/');

/** Messages that arrive while a Tazgo tab is in front. Returns an unsubscribe function. */
export function onForegroundPush(handler: (payload: PushPayload) => void): () => void {
  let unsubscribe: (() => void) | undefined;
  let stopped = false;
  loadMessaging()
    .then(({ fm, messaging }) => {
      if (stopped) return;
      unsubscribe = fm.onMessage(messaging, (message) => {
        const data = message.data ?? {};
        if (!data.title) return;
        handler({ title: data.title, body: data.body ?? '', url: sameSitePath(data.url), tag: data.tag ?? '' });
      });
    })
    .catch(() => undefined);
  return () => {
    stopped = true;
    unsubscribe?.();
  };
}
