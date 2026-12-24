import type {Page} from '@playwright/test';

import {addPasskeyDevice, expect, header, map, test} from './site';
import {shiftsOf, watchShifts, watchWords, wordsOf} from './stillness';

const FORECAST = 'https://api.open-meteo.com/**';

/** Holds the answers to these requests back until the test lets them go. */
const holdBack = async (
  page: Page,
  url: string,
  which: (body: string) => boolean = () => true,
) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  let held = 0;
  await page.route(url, async (route) => {
    if (!which(route.request().postData() ?? '')) return route.fallback();
    held += 1;
    await released;
    return route.fallback();
  });
  return {count: () => held, release};
};

const isCancelling = (body: string) => body.includes('cancel_reservation');

const reserveOne = async (page: Page, held = 1) => {
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: /^Reserve (one|another)$/}).click();
  await expect(
    page.getByRole('main').getByRole('link', {name: /^MR-/}),
  ).toHaveCount(held);
};

const cards = (page: Page) =>
  page.getByRole('main').getByRole('region', {name: /^MR-/});

const cancelFirst = async (page: Page) => {
  await cards(page)
    .filter({hasText: 'Active'})
    .first()
    .getByRole('button', {name: 'Cancel'})
    .press('Enter');
  await page.getByRole('button', {name: 'Cancel reservation'}).press('Enter');
  // The page is hidden from assistive programs until it has faded out.
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
};

for (const [device, viewport] of [
  ['a phone', {width: 375, height: 1600}],
  ['a laptop', {width: 1440, height: 1600}],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({viewport});

    for (const path of ['/', '/planner']) {
      test(`${path} has room for the forecast and the tide`, async ({page}) => {
        await page.emulateMedia({reducedMotion: 'reduce'});
        await page.goto('/');
        await page.getByRole('radio', {name: 'Seven Sisters'}).click();
        await expect(page.getByRole('heading', {level: 1})).toContainText(
          'Seven Sisters',
        );

        await watchShifts(page);
        const forecast = await holdBack(page, 'https://*.open-meteo.com/**');
        await page.goto(path);
        await expect.poll(forecast.count).toBe(2);
        await page.evaluate(() => document.fonts.ready);
        const main = page.getByRole('main');
        await expect(main.getByText('The tide goes')).toBeHidden();
        /** Which side of its stop each name is on that has room. */
        const placesOf = () =>
          map(page)
            .locator('[data-stop]')
            .evaluateAll((stops) =>
              stops.map((stop) => {
                const name = stop.querySelector<SVGElement>('[data-part=name]');
                return name?.style.opacity === '0'
                  ? 'hidden'
                  : (stop as SVGElement).dataset.side;
              }),
            );
        const before = await placesOf();
        // Only what the forecast moves is looked at, and not the font.
        await shiftsOf(page);
        await page.evaluate(() => window.shifts?.splice(0));

        forecast.release();
        await expect(main.getByText('The tide goes from -3.4 m')).toBeVisible();
        await expect(map(page)).toContainText('°C');
        expect(await shiftsOf(page)).toEqual([]);
        // The names on the map stay where they are too.
        expect(await placesOf()).toEqual(before);
      });
    }
  });
}

test('sends the path that was chosen, and not another one first', async ({
  page,
}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await expect(map(page)).toContainText('Mummelsee');

  const html = await (await page.reload())!.text();
  expect(html).toContain('Out-pack your AI on Hornisgrinde');
  await expect(map(page)).toContainText('Mummelsee');
});

test('has the forecast of a path that was pointed at', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  const sisters = page.getByRole('radio', {name: 'Seven Sisters'});
  await sisters.hover();
  await page.waitForLoadState('networkidle');

  await watchWords(page, '#main table');
  await sisters.click();
  await expect(page.getByRole('row', {name: /Cuckmere Haven/})).toContainText(
    '3 °C',
  );
  // The table of one path, and then that of the other with its forecast.
  expect(await wordsOf(page)).toHaveLength(2);
});

test('asks for the forecast again on a press', async ({page}) => {
  let fails = true;
  await page.route(FORECAST, (route) =>
    fails ? route.fulfill({json: {}}) : route.fallback(),
  );
  await page.goto('/');
  const again = page.getByRole('button', {name: 'Try again'});
  await expect(
    page.getByText('Open-Meteo gave no forecast', {exact: false}),
  ).toBeVisible();

  fails = false;
  await again.press('Enter');
  await expect(page.getByRole('row', {name: /South summit/})).toContainText(
    '-11 °C',
  );
  await expect(again).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
});

test.describe('cancelling', () => {
  test.beforeEach(async ({page}) => {
    await addPasskeyDevice(page);
    await reserveOne(page);
  });

  test('shows at once, and does not come back for a moment', async ({page}) => {
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    const count = header(page).getByTestId('reservation-count');
    await expect(count).toHaveText('1');
    const shop = await holdBack(page, '**/api/mcp', isCancelling);
    await watchWords(page, '#main [role=region]');
    await cancelFirst(page);

    // The shop has not even answered.
    await expect(cards(page)).toContainText('Cancelled');
    await expect.poll(shop.count).toBe(1);
    await expect(count).toHaveCount(0);
    await expect(cards(page)).toBeFocused();

    shop.release();
    await expect(
      page.getByText(/^Reservation MR-.* is cancelled$/),
    ).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(cards(page)).toContainText('Cancelled');
    // Active, and then cancelled. Nothing in between, and nothing after it.
    expect(await wordsOf(page)).toHaveLength(2);
  });

  test('does not come back when the list is read meanwhile', async ({page}) => {
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    await page.clock.install();
    const shop = await holdBack(page, '**/api/mcp', isCancelling);
    await watchWords(page, '#main [role=region]');
    await cancelFirst(page);
    await expect.poll(shop.count).toBe(1);

    // Whoever comes back to the tab has the page read it again.
    await page.clock.fastForward('00:40');
    const read = page.waitForResponse('**/_serverFn/**');
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange', {bubbles: true})),
    );
    await (await read).finished();
    await page.clock.runFor(100);
    await expect(cards(page)).toContainText('Cancelled');

    shop.release();
    await expect(
      page.getByText(/^Reservation MR-.* is cancelled$/),
    ).toBeVisible();
    expect(await wordsOf(page)).toHaveLength(2);
  });

  test('is taken back when the shop refuses', async ({page}) => {
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    // The shop refuses a reservation that is not this visitor's.
    await page.route('**/api/mcp', (route) => {
      const body = route.request().postData() ?? '';
      return isCancelling(body)
        ? route.continue({postData: body.replace(/MR-\w{6}/, 'MR-222222')})
        : route.fallback();
    });
    await cancelFirst(page);

    await expect(
      page.getByText('You have no reservation MR-222222.'),
    ).toBeVisible();
    await expect(cards(page)).toContainText('Active');
    await expect(
      cards(page).getByRole('button', {name: 'Cancel'}),
    ).toBeVisible();
    await expect(header(page).getByTestId('reservation-count')).toHaveText('1');
  });

  test('two at a time do not bring each other back', async ({page}) => {
    await reserveOne(page, 2);
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    const names = () => cards(page).getByRole('heading').allTextContents();
    const order = await names();
    expect(order).toHaveLength(2);
    let answered = 0;
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/mcp', async (route) => {
      if (isCancelling(route.request().postData() ?? '')) {
        answered += 1;
        // The first one goes through while the second one is still on its way.
        if (answered === 2) await released;
        else await expect(page.getByText('Cancelled')).toHaveCount(2);
      }
      return route.fallback();
    });
    await cancelFirst(page);
    await cancelFirst(page);
    await expect(
      page.getByText(/^Reservation MR-.* is cancelled$/),
    ).toHaveCount(1);
    await watchWords(page, '#main');
    await page.waitForLoadState('networkidle');
    release();
    await expect(
      page.getByText(/^Reservation MR-.* is cancelled$/),
    ).toHaveCount(2);
    await page.waitForLoadState('networkidle');

    expect(await wordsOf(page)).toHaveLength(1);
    expect(await names()).toEqual(order);
  });
});

test('offers no unit that is gone, once one is reserved', async ({page}) => {
  await addPasskeyDevice(page);
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  await watchWords(page, '[aria-label="Price and stock"]');
  await page.getByRole('button', {name: 'Reserve one'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();
  await page.waitForLoadState('networkidle');

  // The badge and the button change together.
  await expect
    .poll(async () =>
      (await wordsOf(page)).filter((words) => words.includes('Reserved as')),
    )
    .toHaveLength(1);
});

test.describe('the second person', () => {
  // The browser reports each answer with an error.
  test.use({mayMissFiles: true});

  test('hears that the shop is silent, and that it is back', async ({page}) => {
    await page.clock.install();
    let silent = true;
    await page.route('**/_serverFn/**', (route) =>
      silent ? route.fulfill({status: 500}) : route.fallback(),
    );
    await page.goto('/approve#a-link-that-nobody-made');
    const title = page.getByRole('heading', {level: 1});
    await expect(title).toHaveText('The shop did not answer');
    await watchWords(page, 'h1');
    await page.clock.fastForward('00:05');
    await page.clock.fastForward('00:05');

    silent = false;
    await page.clock.fastForward('00:05');
    await expect(title).toHaveText('This link leads nowhere');
    await expect
      .poll(() => wordsOf(page))
      .toEqual(['The shop did not answer', 'This link leads nowhere']);
  });
});
