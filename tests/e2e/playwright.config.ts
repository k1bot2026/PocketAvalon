import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:8084',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  use: {
    baseURL: 'http://localhost:8084',
    ...devices['Pixel 5'],
  },
});
