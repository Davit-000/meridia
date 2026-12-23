import type {Page} from '@playwright/test';

import {addPasskeyDevice, expect, test} from './site';

/** Its name says when one is held already. */
const reserve = (page: Page) =>
  page.getByRole('button', {name: /^Reserve (one|another)$/});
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

test('says why when someone else took the last unit', async ({
  page,
  browser,
}) => {
  const path = '/instruments/pocket-seismograph';
  const badge = (visitor: Page, text: string) =>
    visitor.getByRole('main').getByText(text, {exact: true});
  const rival = await (await browser.newContext()).newPage();
  await addPasskeyDevice(rival);
  await addPasskeyDevice(page);

  await rival.goto(path, {waitUntil: 'networkidle'});
  for (const left of ['2 in stock', '1 in stock']) {
    await reserve(rival).click();
    await expect(badge(rival, left)).toBeVisible();
  }
  await page.goto(path, {waitUntil: 'networkidle'});
  await expect(badge(page, '1 in stock')).toBeVisible();
  await reserve(rival).click();
  await expect(badge(rival, 'Out of stock')).toBeVisible();

  await reserve(page).click();
  // The problem has to outlast the stock that is read again after it.
  await expect(badge(page, 'Out of stock')).toBeVisible();
  await expect(reserve(page)).toBeHidden();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'The Pocket Seismograph is out of stock.',
  );
});
