import {defineConfig, devices} from '@playwright/test';

const PORT = 5190;
const url = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {baseURL: url, trace: 'retain-on-failure'},
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: {width: 1440, height: 900},
      },
    },
  ],
  // The production build, with the content security policy visitors get.
  webServer: {
    command: 'node server.prod.mjs',
    url: `${url}/api/health`,
    env: {
      NODE_ENV: 'production',
      PORT: String(PORT),
      DATA_DIR: 'memory://',
      APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
      RATE_LIMIT_PER_MINUTE: '5000',
    },
  },
});
