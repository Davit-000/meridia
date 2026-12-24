import {defineConfig, devices} from '@playwright/test';

const chrome = {
  ...devices['Desktop Chrome'],
  viewport: {width: 1440, height: 900},
};
const env = {
  NODE_ENV: 'production',
  APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
};

const NODE = 'http://localhost:5190';
const CLOUDFLARE = 'http://localhost:5194';

// Both production builds, with the content security policy visitors get.
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // The longest wait in a test is a minute, for a whole night of `night-box.ts`.
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  // A scripted plan takes about four seconds, and longer on a busy machine.
  expect: {timeout: 12_000},
  use: {
    trace: 'retain-on-failure',
    // Drawn without a graphics chip, the relief would slow every test down.
    // Without 3D they get the printed map. `terrain.spec.ts` turns it on.
    launchOptions: {args: ['--disable-3d-apis']},
  },
  projects: [
    {
      name: 'node',
      use: {...chrome, baseURL: NODE},
      testIgnore: 'cloudflare.spec.ts',
    },
    {
      name: 'cloudflare',
      use: {...chrome, baseURL: CLOUDFLARE},
      testIgnore: ['node.spec.ts', 'sleepy-shop.spec.ts'],
    },
  ],
  webServer: [
    {
      command: 'node server.prod.mjs',
      url: `${NODE}/api/health/database`,
      env: {
        ...env,
        PORT: '5190',
        DATA_DIR: 'memory://',
        // Each test comes from an address of its own: see `tests/browser/site.ts`.
        ADDRESS_HEADER: 'cf-connecting-ip',
      },
    },
    {
      command: 'node tests/support/cloudflare-host.ts',
      url: `${CLOUDFLARE}/api/health/database`,
      env,
    },
  ],
});
