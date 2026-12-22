import type {Page} from '@playwright/test';

import {test as base, expect} from '@playwright/test';

export {expect};

/** Fails on any page error, blocked resource or console error. */
export const test = base.extend<{clean: void}>({
  clean: [
    async ({page}, provide) => {
      const problems: Array<string> = [];
      page.on('pageerror', ({message}) => problems.push(message));
      page.on('console', (message) => {
        const expected = message.text().includes('status of 404');
        if (message.type() === 'error' && !expected) {
          problems.push(message.text());
        }
      });
      await provide();
      expect(problems).toEqual([]);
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
