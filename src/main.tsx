import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App.tsx';
import {legacyRedirect} from './routing/routes';
import './index.css';

// Old email links (/?auth=reset-password&token=…, /?profile=email-changed) move to their paths
// before the router starts, so the app only ever sees the new URLs.
const legacy = legacyRedirect(window.location.pathname, window.location.search);
if (legacy) window.history.replaceState(null, '', `${legacy}${window.location.hash}`);

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
