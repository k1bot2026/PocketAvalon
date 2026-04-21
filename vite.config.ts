import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirnameVite = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirnameVite, 'package.json'), 'utf-8'));
const commitHash = (() => {
  try { return execSync('git rev-parse --short HEAD', { cwd: __dirnameVite }).toString().trim(); }
  catch { return 'dev'; }
})();

const shouldUploadSourceMaps =
  !!process.env.SENTRY_AUTH_TOKEN &&
  !!process.env.SENTRY_ORG &&
  !!process.env.SENTRY_PROJECT;

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PocketAvalon',
        short_name: 'PocketAvalon',
        description: 'Your pocket-size Avalon table assistant',
        theme_color: '#0B1A2E',
        background_color: '#0B1A2E',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
    ...(shouldUploadSourceMaps ? [sentryVitePlugin({
      authToken: process.env.SENTRY_AUTH_TOKEN,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      sourcemaps: { filesToDeleteAfterUpload: ['dist/**/*.map'] },
    })] : []),
  ],
  build: { sourcemap: true },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version ?? '0.0.0'),
    __APP_COMMIT__: JSON.stringify(commitHash),
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: true, port: 8084 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
    exclude: ['node_modules', 'dist', 'tests/e2e/**'],
  },
});
