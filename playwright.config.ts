import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
/** Gesetzt → Tests laufen gegen diese URL (z. B. die Live-Seite) statt gegen einen lokalen Build. */
const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${PORT}/v-quest/`,
  },
  projects: [
    {
      name: 'mobil-hochkant',
      use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'screens',
      testDir: 'tests/screens',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  // Smoke-Test läuft gegen den Produktions-Build unter /v-quest/
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}/v-quest/`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
