import type {Page} from '@playwright/test';

import {addPasskeyDevice, expect, test} from './site';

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

test('forgets a problem on the next instrument', async ({page}) => {
  const device = await addPasskeyDevice(page);
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await reserve(page).click();
  await expect(done(page)).toBeVisible();
  await device.forget();
  await reserve(page).click();
  const problem = page.getByRole('main').getByRole('alert');
  await expect(problem).toBeVisible();

  // Straight from one instrument to another, the page stays mounted.
  await page.evaluate(() => {
    history.pushState({}, '', '/instruments/clarity-tube');
  });
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Clarity Tube',
  );
  await expect(problem).toBeHidden();
});
