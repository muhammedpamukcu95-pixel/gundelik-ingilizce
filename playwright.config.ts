import { defineConfig } from '@playwright/test';

// WebKit cannot be downloaded in the build environment, so e2e runs on the
// preinstalled Chrome. iOS-specific behaviour is checked on the real iPhone.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4173/',
    launchOptions: { executablePath: process.env.E2E_CHROME ?? '/usr/bin/google-chrome' },
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173/',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
