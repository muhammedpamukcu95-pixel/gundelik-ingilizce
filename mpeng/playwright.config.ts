import { defineConfig, devices } from '@playwright/test';

// WebKit cannot be downloaded here, so this runs on Chrome with the iPhone's screen; the iPhone itself is checked by hand.
export default defineConfig({
  testDir: './e2e',
  use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', baseURL: 'http://localhost:4180/', launchOptions: { executablePath: process.env.E2E_CHROME ?? '/usr/bin/google-chrome' } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4180/', reuseExistingServer: false, timeout: 120_000 },
});
