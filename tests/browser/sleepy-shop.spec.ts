import type {Page} from '@playwright/test';
import type {SleepyShop} from '../support/sleepy-shop';

import {openSleepyShop} from '../support/sleepy-shop';
import {addPasskeyDevice, expect, test as base} from './site';
import {shiftsOf, watchShifts, watchWords, wordsOf} from './stillness';

// One database for all, which each test puts to sleep or takes away.
base.describe.configure({mode: 'serial'});

const test = base.extend<object, {shop: SleepyShop}>({
  shop: [
    async ({browserName: _}, provide) => {
      const shop = await openSleepyShop({port: 5197});
      await provide(shop);
      await shop.close();
    },
    {scope: 'worker'},
  ],
  baseURL: async ({shop}, provide) => provide(shop.origin),
});

const ASLEEP = {wakesAfterMs: 1500};

/** Someone new has reserved nothing, and the shop knows that without asking. */
const comeBack = async (page: Page, shop: SleepyShop) => {
  shop.setMood('awake');
  await page.goto('/guides', {waitUntil: 'networkidle'});
};

/** Whether the same page is still there, with all that it keeps. */
const keepsPage = async (page: Page) => {
  await page.evaluate(() => {
    document.documentElement.dataset.kept = 'yes';
  });
  return () => expect(page.locator('html')).toHaveAttribute('data-kept', 'yes');
};

const PAGES = [
  {path: '/catalog', first: 'Ridge Altimeter', then: '18 in stock'},
  {path: '/catalog?inStock=true', first: 'Catalog', then: '13 instruments'},
  {
    path: '/instruments/night-compass',
    first: 'Used in',
    then: 'Your passkey confirms it.',
  },
  {path: '/rob-the-shop', first: 'Rob this shop', then: 'Choose your way in'},
  {
    path: '/reservations',
    first: 'Kept for this browser only.',
    then: 'You have none yet',
  },
];

for (const [device, viewport] of [
  ['a phone', {width: 375, height: 812}],
  ['a laptop', {width: 1440, height: 900}],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({viewport});

    for (const {path, first, then} of PAGES) {
      test(`${path} is there before the database, and stays where it is`, async ({
        page,
        shop,
      }) => {
        await comeBack(page, shop);
        await watchShifts(page);
        shop.setMood(ASLEEP);
        await page.goto(path, {waitUntil: 'commit'});
        const main = page.getByRole('main');
        await expect(main.getByText(first).first()).toBeVisible();
        await expect(main.getByText(then).first()).toBeHidden();

        await expect(main.getByText(then).first()).toBeVisible();
        expect(await shiftsOf(page)).toEqual([]);
      });
    }
  });
}

test.describe('without the database', () => {
  // The browser reports each answer with an error.
  test.use({mayMissFiles: true});

  test('the catalog opens, and finds the stock again', async ({page, shop}) => {
    await comeBack(page, shop);
    shop.setMood('away');
    await page.goto('/catalog', {waitUntil: 'networkidle'});
    const main = page.getByRole('main');
    await expect(main.getByText('Stock unknown')).toHaveCount(14);
    await expect(main).toContainText('14 instruments');
    const same = await keepsPage(page);

    const check = main.getByRole('button', {name: 'Check the stock'});
    await check.press('Enter');
    await expect(main.getByRole('button', {name: 'Checking'})).toBeFocused();
    await expect(check).toBeFocused();
    await expect(main.getByText('Stock unknown')).toHaveCount(14);

    shop.setMood('awake');
    await check.press('Enter');
    await expect(main.getByText('18 in stock')).toBeVisible();
    await expect(main.getByText('Stock unknown')).toHaveCount(0);
    await expect(main).toBeFocused();
    await same();
  });

  test('an instrument says why it cannot be reserved, until it can', async ({
    page,
    shop,
  }) => {
    await comeBack(page, shop);
    shop.setMood('away');
    await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
    const offer = page.getByRole('region', {name: 'Price and stock'});
    await expect(offer.getByRole('alert')).toContainText('cannot tell');
    await expect(offer).not.toContainText('Reserve one');

    shop.setMood('awake');
    await offer.getByRole('button', {name: 'Try again'}).click();
    await expect(
      offer.getByRole('button', {name: 'Reserve one'}),
    ).toBeVisible();
    await expect(offer.getByRole('alert')).toHaveCount(0);
  });

  test('the reservations are read again without a new page', async ({
    page,
    shop,
  }) => {
    await comeBack(page, shop);
    shop.setMood('away');
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    const main = page.getByRole('main');
    await expect(main.getByRole('alert')).toContainText('is still held');
    await expect(main).not.toContainText('You have none yet');
    const same = await keepsPage(page);

    shop.setMood('awake');
    await main.getByRole('button', {name: 'Try again'}).click();
    await expect(main).toContainText('You have none yet');
    await same();
  });

  test('a page finds out by itself, and does not flicker meanwhile', async ({
    page,
    shop,
  }) => {
    await comeBack(page, shop);
    await page.clock.install();
    shop.setMood('away');
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    // Each try fails until the shop is back.
    await watchWords(page, 'main');
    const tried = page.waitForResponse('**/_serverFn/**');
    await page.clock.fastForward('00:20');
    await tried;
    await page.clock.fastForward('00:05');
    shop.setMood('awake');
    await page.clock.fastForward('01:00');
    await expect(page.getByRole('main')).toContainText('You have none yet');

    await expect.poll(async () => (await wordsOf(page)).length).toBe(2);
  });
});

test('shows a skeleton for long enough to be seen, or not at all', async ({
  page,
  shop,
}) => {
  await comeBack(page, shop);
  await page.addInitScript(() => {
    const seen: Array<string> = [];
    window.seen = seen;
    let since = 0;
    const look = (now: number) => {
      const waits = document.querySelector('main [data-slot=skeleton]');
      if (waits && !since) since = now;
      if (!waits && since) seen.push(String(now - since));
      if (!waits) since = 0;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  // Just later than the page is willing to wait.
  shop.setMood({wakesAfterMs: 200});
  await page.goto('/catalog');
  await expect(page.getByText('18 in stock')).toBeVisible();

  await expect.poll(async () => (await wordsOf(page)).length).toBe(1);
  // A picture or two can be missing at either end.
  expect(Number((await wordsOf(page))[0])).toBeGreaterThan(200);
});

test('goes to the kit for two that a link names, also when it comes late', async ({
  page,
  shop,
}) => {
  await comeBack(page, shop);
  shop.setMood(ASLEEP);
  await page.setViewportSize({width: 375, height: 500});
  await page.goto('/reservations#for-two', {waitUntil: 'commit'});

  await expect(page.locator('#for-two')).toBeInViewport({ratio: 0.3});
  await expect
    .poll(() =>
      page
        .locator('#for-two')
        .evaluate((kit) => Math.round(kit.getBoundingClientRect().top)),
    )
    .toBeLessThan(60);
});

test('shows a kit that is held as held from the start', async ({
  page,
  shop,
}) => {
  shop.setMood('awake');
  await addPasskeyDevice(page);
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Reserve one'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();

  await watchShifts(page);
  shop.setMood('awake');
  await page.goto('/instruments/night-compass', {waitUntil: 'commit'});
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(await shiftsOf(page)).toEqual([]);
});
