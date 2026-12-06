import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App.tsx';
import {legacyRedirect} from './routing/routes';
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

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
