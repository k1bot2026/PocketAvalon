import * as Sentry from '@sentry/react';

export function initSentry(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return; // dev or missing config — stay silent
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    integrations: [],
    tracesSampleRate: 0.1,
    ignoreErrors: [
      'ResizeObserver loop', // harmless browser noise
    ],
  });
}

export { Sentry };
