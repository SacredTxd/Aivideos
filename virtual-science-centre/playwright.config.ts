import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the production build served by `vite preview`.
// WebKit is listed for the owner's machine; set E2E_BROWSERS=chromium where only Chromium is installed.
const want = (process.env.E2E_BROWSERS ?? 'chromium,webkit,tablet').split(',');
const all = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
  { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1366, height: 768 } } },
  { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: false } },
];
export default defineConfig({
  testDir: 'tests/e2e',
  // generous: the tests draw the whole campus with a software renderer
  timeout: 300_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  projects: all.filter((p) => want.includes(p.name)),
  webServer: [
    { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 60_000 },
    // the sign-in service for tests/e2e/account.spec.ts: an empty database in memory and a passphrase the tests know
    {
      command: 'npm run api',
      // ready when the port answers: the service refuses a plain GET, so there is no page to ask for
      port: 8787,
      env: { PORT: '8787', TEACHER_PASSPHRASE: process.env.E2E_PASSPHRASE ?? 'e2e test passphrase', TOKEN_SECRET: 'e2e' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
