import type {Page} from '@playwright/test';

import {
  addPasskeyDevice,
  expect,
  openPage,
  planTrip,
  test,
  testWithAi,
} from './site';

const held = (page: Page) => page.getByText(/^Reserved as MR-/);
const code = /^MR-[A-Z2-9]{6}$/;

test('says on an instrument’s page that it is reserved', async ({page}) => {
  await addPasskeyDevice(page);
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Reserve one'}).press('Enter');
  await expect(held(page)).toBeVisible();
  // Whoever uses the keyboard goes on from here, and not from the top.
  const another = page.getByRole('button', {name: 'Reserve another'});
  await expect(another).toBeFocused();
  await expect(page.getByRole('button', {name: 'Reserve one'})).toHaveCount(0);

  // It is still so on the next visit, and as long as it is held.
  await openPage(page, 'Shop');
  await page.goBack();
  await expect(held(page)).toBeVisible();
  await page.getByRole('main').getByRole('link', {name: code}).click();
  await expect(page).toHaveURL('/reservations');
  await page.getByRole('button', {name: 'Cancel'}).click();
  await page.getByRole('button', {name: 'Cancel reservation'}).click();
  await expect(page.getByRole('main')).toContainText('Cancelled');
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await expect(page.getByRole('button', {name: 'Reserve one'})).toBeVisible();
});

test('lets someone reserve a second one who wants it', async ({page}) => {
  await addPasskeyDevice(page);
  await page.goto('/instruments/slope-clinometer', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Reserve one'}).click();
  await expect(held(page)).toBeVisible();
  await page.getByRole('button', {name: 'Reserve another'}).click();

  await expect(
    page.getByRole('main').getByRole('link', {name: code}),
  ).toHaveCount(2);
});

test('keeps the focus and ignores presses while it waits', async ({page}) => {
  await addPasskeyDevice(page);
  let asked = 0;
  let release = () => {};
  const answered = new Promise<void>((resolve) => (release = resolve));
  await page.goto('/instruments/clarity-tube', {waitUntil: 'networkidle'});
  await page.route('**/_serverFn/**', async (route) => {
    if (route.request().method() === 'POST') asked += 1;
    await answered;
    await route.continue();
  });
  await page.getByRole('button', {name: 'Reserve one'}).press('Enter');
  const waiting = page.getByRole('button', {name: 'Waiting for your passkey'});
  await expect(waiting).toBeFocused();
  await expect(waiting).toBeDisabled();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  expect(asked).toBe(1);
  await page.waitForTimeout(500);

  release();
  await expect(held(page)).toBeVisible();
  // A browser takes the focus from a disabled button, but not at once.
  await expect(page.getByRole('button', {name: /^Reserve/})).toBeFocused();
});

testWithAi('says it of a planned kit too', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await planTrip(page, 'Mount Aragats');
  await page.getByRole('button', {name: 'Reserve this kit'}).click();

  await expect(held(page)).toBeVisible();
  await expect(
    page.getByRole('button', {name: 'Reserve this kit'}),
  ).toHaveCount(0);
});
