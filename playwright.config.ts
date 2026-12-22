import {defineConfig, devices} from '@playwright/test';

const chrome = {
  ...devices['Desktop Chrome'],
  viewport: {width: 1440, height: 900},
};
const env = {
  NODE_ENV: 'production',
  APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
  RATE_LIMIT_PER_MINUTE: '5000',
};

const NODE = 'http://localhost:5190';
const VERCEL = 'http://localhost:5194';

// Both production builds, with the content security policy visitors get.
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {trace: 'retain-on-failure'},
  projects: [
    {
      name: 'node',
      use: {...chrome, baseURL: NODE},
      testIgnore: 'vercel.spec.ts',
    },
    {
      name: 'vercel',
      use: {...chrome, baseURL: VERCEL},
      testIgnore: 'node.spec.ts',
    },
  ],
  webServer: [
    {
      command: 'node server.prod.mjs',
      url: `${NODE}/api/health`,
      env: {...env, PORT: '5190', DATA_DIR: 'memory://'},
    },
    {
      command: 'node tests/support/vercel-host.ts',
      url: `${VERCEL}/api/health`,
      env: {...env, PORT: '5194', VERCEL: '1', VERCEL_ENV: 'production'},
    },
  ],
});
