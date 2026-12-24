import type {Page} from '@playwright/test';

import {test as base, expect} from '@playwright/test';

export {expect};

/**
 * Fails on any page error, blocked resource or console error. Each test comes
 * from an address of its own, so they do not share one rate limit.
 */
export const test = base.extend<{
  clean: void;
  weather: void;
  /** Files are lost on purpose, and the browser reports each of them. */
  mayMissFiles: boolean;
}>({
  mayMissFiles: [false, {option: true}],
  // The same frost on every day, so that a test does not depend on the weather.
  weather: [
    async ({page}, provide) => {
      await page.route('https://*.open-meteo.com/**', (route) => {
        const {pathname, searchParams} = new URL(route.request().url());
        const heights = searchParams.get('elevation')?.split(',') ?? [];
        return route.fulfill({
          json: pathname.includes('marine')
            ? {
                hourly: {
                  sea_level_height_msl: [-3.4, 0, 3],
                  sea_surface_temperature: [11, 11, 12],
                },
              }
            : heights.map((height) => ({
                daily: {
                  temperature_2m_min: [Number(height) > 3500 ? -11 : 3],
                  temperature_2m_max: [9],
                  wind_gusts_10m_max: [12],
                  precipitation_sum: [0],
                },
              })),
        });
      });
      await provide();
    },
    {auto: true},
  ],
  // Playwright wants a pattern here, even for no fixtures.
  // eslint-disable-next-line no-empty-pattern
  extraHTTPHeaders: async ({}, provide, {testId}) => {
    await provide({'cf-connecting-ip': `2001:db8:0:${testId.slice(-4)}::1`});
  },
  clean: [
    async ({page, mayMissFiles}, provide) => {
      const problems: Array<string> = [];
      page.on('pageerror', ({message}) => problems.push(message));
      page.on('console', (message) => {
        const expected = message.text().includes('status of 404');
        if (message.type() === 'error' && !expected) {
          problems.push(message.text());
        }
      });
      await provide();
      if (!mayMissFiles) expect(problems).toEqual([]);
    },
    {auto: true},
  ],
});

/** The site with the scripted wallet on, as its button leaves it. */
export const testWithAi = test.extend<{ready: void}>({
  ready: [
    async ({page}, provide) => {
      await page.addInitScript(() =>
        sessionStorage.setItem('meridian:scripted-wallet', 'on'),
      );
      await addPasskeyDevice(page);
      await provide();
    },
    {auto: true},
  ],
});

/** A passkey device that recognises its owner without asking. */
export const addPasskeyDevice = async (page: Page) => {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('WebAuthn.enable');
  const {authenticatorId} = await devtools.send(
    'WebAuthn.addVirtualAuthenticator',
    {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    },
  );
  return {
    forget: () => devtools.send('WebAuthn.clearCredentials', {authenticatorId}),
  };
};

export const header = (page: Page) => page.getByRole('banner').first();

export const assistant = (page: Page) =>
  page.getByRole('dialog', {name: 'Ask Meridian'});

export const ask = async (page: Page, question: string) => {
  const panel = assistant(page);
  // A click before the page is interactive does nothing, so it is repeated.
  await expect(async () => {
    if (!(await panel.isVisible())) {
      await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
    }
    await expect(panel).toBeVisible({timeout: 500});
  }).toPass();
  // There is no Send while the answer before it is still being written.
  await expect(panel.getByRole('button', {name: 'Send'})).toBeVisible();
  await panel.getByRole('textbox').fill(question);
  // Enter does nothing while an attached file is still being read.
  await expect(panel.getByRole('button', {name: 'Send'})).toBeEnabled();
  await panel.getByRole('textbox').press('Enter');
};

export const planner = (page: Page) =>
  page.getByRole('group', {name: 'Your trip'});

/** Leaves the game for the planner, with the path that was chosen there. */
export const openPlanner = async (page: Page) => {
  await page.getByRole('link', {name: 'Or just have a kit planned'}).click();
  await expect(page).toHaveURL('/planner');
};

/** Opens a page by its entry in the header. The footer has the same names. */
export const openPage = (page: Page, name: string) =>
  header(page).getByRole('link', {name, exact: true}).click();

/** Chooses one of the paths and has a kit planned for it. */
export const planTrip = async (page: Page, name: string) => {
  await expect(header(page)).toContainText('Your AI');
  await page.getByRole('radio', {name}).click();
  await openPlanner(page);
  await page.getByRole('button', {name: 'Plan my kit'}).click();
};

/** Shows the fields of the trip. The page needs none of them to start. */
export const openTrip = (page: Page) =>
  page.getByRole('button', {name: 'Change the trip'}).click();

/** The picture of the path. Only what is drawn on it can be read from it. */
export const map = (page: Page) => page.getByTestId('trip-map');
