import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style/global.css';
import { installCryptoSubtlePolyfill } from './lib/crypto-polyfill';
import { initSentry } from './observability/sentry';
import { ErrorBoundary } from './observability/ErrorBoundary';
import { loadTurnConfig } from './net/turn';

installCryptoSubtlePolyfill();
initSentry();

// Load TURN credentials before first render. Without them, only same-NAT peers
// can connect; cross-NAT (e.g. phone+laptop on different networks) needs a relay.
await loadTurnConfig();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
