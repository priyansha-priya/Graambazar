import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClientProvider} from '@tanstack/react-query';
import {BrowserRouter} from 'react-router-dom';
import App from './App.tsx';
import {legacyRedirect} from './routing/routes';
import {queryClient} from './lib/queryClient';
import './index.css';

// Old email links (/?auth=reset-password&token=…, /?profile=email-changed) move to their paths
// before the router starts, so the app only ever sees the new URLs.
const legacy = legacyRedirect(window.location.pathname, window.location.search);
if (legacy) window.history.replaceState(null, '', `${legacy}${window.location.hash}`);

// After a deploy, a tab still running the old build asks for chunk files that no longer exist.
// Vite fires vite:preloadError when such an import fails: reload once to pick up the new build.
// The timestamp guard stops a reload loop if the chunk is missing for another reason.
const CHUNK_RELOAD_KEY = 'tazgo:chunk-reload-at';
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
  if (Date.now() - last < 10_000) return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

// Dev only: the query cache inspector (bottom corner). Not part of the production build.
const QueryDevtools = import.meta.env.DEV
  ? lazy(() => import('@tanstack/react-query-devtools').then((m) => ({default: m.ReactQueryDevtools})))
  : null;

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    {QueryDevtools && (
      <Suspense fallback={null}>
        <QueryDevtools buttonPosition="bottom-left" />
      </Suspense>
    )}
  </QueryClientProvider>
);
