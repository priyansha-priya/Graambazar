/* Tazgo push notifications (Firebase Cloud Messaging, used only for push; login stays Better Auth).
 *
 * Registered by src/lib/push.ts with the public Firebase web config in the query string.
 * The backend (src/lib/push.ts there) sends data-only messages { title, body, url, tag }:
 * when no Tazgo tab is in front this worker shows them; an open Tazgo tab shows a toast instead.
 * Keep the SDK version in step with the "firebase" package in package.json.
 */

// Take control of open tabs at once, so a notification tap can move them to its page
// (WindowClient.navigate only works on tabs this worker controls). There is no fetch handler.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// Registered before the Firebase scripts so a tap on our notifications always reaches this handler.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.url) || '/';
  // Only pages of this site: never open another origin from a message.
  // (A check on the parsed origin: '//other.site' also starts with '/'.)
  let target = self.location.origin + '/';
  try {
    const url = new URL(path, self.location.origin);
    if (url.origin === self.location.origin) target = url.href;
  } catch { /* keep the home page */ }
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const tab = tabs.find((client) => new URL(client.url).origin === self.location.origin);
    if (tab) {
      await tab.focus();
      if ('navigate' in tab) return tab.navigate(target).catch(() => undefined);
      return undefined;
    }
    return self.clients.openWindow(target);
  })());
});

importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js');

const params = new URL(self.location.href).searchParams;
firebase.initializeApp({
  apiKey: params.get('apiKey'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
});

firebase.messaging().onBackgroundMessage((payload) => {
  const data = payload.data || {};
  if (!data.title) return undefined;
  return self.registration.showNotification(data.title, {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    // Android status-bar badge: white on clear (Android uses only the alpha).
    badge: '/assets/brand/push-badge/tazgo-push-badge-android-96.png',
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    data: { url: data.url || '/' },
  });
});
