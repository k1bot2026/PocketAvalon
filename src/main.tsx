import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style/global.css';
import { initSentry } from './observability/sentry';
import { ErrorBoundary } from './observability/ErrorBoundary';

initSentry();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
