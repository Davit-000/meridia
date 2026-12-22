import type {Page} from '@playwright/test';

import {addPasskeyDevice, ask, expect, test, testWithAi} from './site';

const reserve = (page: Page) => page.getByRole('button', {name: 'Reserve one'});
const done = (page: Page) => page.getByText(/^Reserved as MR-/);

test('makes a new passkey for a visitor who deleted theirs', async ({page}) => {
  const device = await addPasskeyDevice(page);
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await reserve(page).click();
  await expect(done(page)).toBeVisible();

  await device.forget();
  await page.reload({waitUntil: 'networkidle'});
  await reserve(page).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'make a new one',
  );
  await reserve(page).click();
  await expect(done(page)).toBeVisible();
});

testWithAi('starts afresh on the next instrument', async ({page}) => {
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await reserve(page).click();
  await expect(done(page)).toBeVisible();

  // Straight from one instrument to another, the page stays mounted.
  await ask(page, 'Open the stream thermometer');
  await expect(page).toHaveURL(/stream-thermometer/);
  await expect(reserve(page)).toBeVisible();
  await expect(done(page)).toBeHidden();
});
