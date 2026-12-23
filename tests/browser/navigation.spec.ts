import type {Page} from '@playwright/test';

import {
  addPasskeyDevice,
  expect,
  header,
  openPage,
  test,
  testWithAi,
} from './site';

const PAGES = [
  ['Play', '/', /^Out-pack your AI on/],
  ['Plan a kit', '/planner', /^Watch an AI pack for/],
  ['Rob us', '/rob-the-shop', 'Rob this shop'],
  ['Shop', '/catalog', 'Shop'],
  ['Under the hood', '/under-the-hood', 'Under the hood'],
  ['Reservations', '/reservations', 'Your reservations'],
] as const;

const title = (page: Page) => page.getByRole('heading', {level: 1});

/** The entries that are marked in the header. The site's name is none. */
const marked = (page: Page) =>
  header(page)
    .getByRole('link')
    .and(page.locator('[aria-current]'))
    .filter({hasNotText: 'Meridian'});

test.describe('the menu', () => {
  test('opens a page of its own with each entry', async ({page}) => {
    await page.goto('/guides', {waitUntil: 'networkidle'});
    const titles = new Set<string>();
    for (const [name, path, heading] of PAGES) {
      await openPage(page, name);
      await expect(page).toHaveURL(path);
      await expect(title(page)).toHaveText(heading);
      await expect(marked(page)).toHaveText([name]);
      titles.add(await page.title());
    }
    expect(titles.size).toBe(PAGES.length);
  });

  test('says what is open on pages without an entry', async ({page}) => {
    for (const [path, name] of [
      ['/instruments/ridge-altimeter', 'Shop'],
      ['/guides', 'Shop'],
      ['/guides/calibration', 'Shop'],
      ['/challenge/aragats#wc', 'Play'],
    ] as const) {
      await page.goto(path);
      await expect(marked(page)).toHaveText([name]);
    }
  });

  test('opens the same pages on a phone, in their groups', async ({page}) => {
    await page.setViewportSize({width: 360, height: 740});
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/guides', {waitUntil: 'networkidle'});
    const menu = page.getByRole('dialog', {name: 'Meridian'});
    for (const [name, path, heading] of PAGES) {
      await page.getByRole('button', {name: 'Menu'}).click();
      await menu.getByRole('link', {name}).click();
      await expect(menu).toBeHidden();
      await expect(page).toHaveURL(path);
      await expect(title(page)).toHaveText(heading);
    }
    await page.getByRole('button', {name: 'Menu'}).click();
    await expect(
      menu.getByRole('link', {name: 'Reservations'}),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      menu.getByRole('group', {name: 'Try it'}).getByRole('link'),
    ).toHaveText(['Play', 'Plan a kit', 'Rob us']);
  });

  test('has every page in the footer, the guides too', async ({page}) => {
    await page.goto('/');
    const pages = page.getByRole('navigation', {name: 'All pages'});

    await expect(pages.getByRole('link')).toHaveCount(PAGES.length + 1);
    await pages.getByRole('link', {name: 'Guides'}).click();
    await expect(title(page)).toHaveText('Guides');
  });
});

test.describe('links', () => {
  test('lead from an instrument and from the guides to the shop', async ({
    page,
  }) => {
    for (const path of ['/instruments/ridge-altimeter', '/guides']) {
      await page.goto(path);
      await page
        .getByRole('navigation', {name: 'breadcrumb'})
        .getByRole('link', {name: 'Shop'})
        .click();
      await expect(page).toHaveURL('/catalog');
    }
    await page.getByRole('link', {name: /Read the guides/}).click();
    await expect(page).toHaveURL('/guides');
  });

  test('lead from a missing page to the shop', async ({page}) => {
    await page.goto('/telescopes');
    await page.getByRole('link', {name: 'Go to the shop'}).click();
    await expect(page).toHaveURL('/catalog');
  });

  test('lead from an empty list of reservations to the planner', async ({
    page,
  }) => {
    await page.goto('/reservations');
    await page
      .getByRole('main')
      .getByRole('link', {name: 'Plan a kit'})
      .click();
    await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
  });

  test('lead from the home page through three doorways', async ({page}) => {
    for (const [name, path] of [
      [/^Plan a kit/, '/planner'],
      [/^Rob the shop/, '/rob-the-shop'],
      [/^Approve with a second person/, '/reservations#for-two'],
    ] as const) {
      await page.goto('/');
      await page.getByRole('main').getByRole('link', {name}).click();
      await expect(page).toHaveURL(path);
    }
    await expect(
      page.getByRole('button', {name: 'Reserve it with someone'}),
    ).toBeInViewport();
  });
});

test.describe('an old address', () => {
  test('keeps the filters of the catalog', async ({page}) => {
    await page.goto('/?query=wind&maxPriceUsd=150&utm_source=mail');

    await expect(page).toHaveURL('/catalog?query=wind&maxPriceUsd=150');
    const filters = page.getByRole('group', {name: 'Active filters'});
    await expect(filters).toContainText('wind');
    await expect(filters).toContainText('Up to $150');
    // The game is still there for the same browser.
    await page.goto('/');
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('button', {name: 'Pack my kit'})).toBeVisible();
  });

  test('with #catalog opens the shop, and Back does not return to it', async ({
    page,
  }) => {
    await page.goto('/guides');
    await page.goto('/#catalog');
    await expect(page).toHaveURL('/catalog');
    await expect(title(page)).toHaveText('Shop');

    await page.goBack();
    await expect(page).toHaveURL('/guides');
  });
});

test.describe('the reservations', () => {
  const kits = (page: Page) =>
    page.getByRole('main').getByRole('heading', {level: 2});

  test('are counted in the header, and stand before the kit for two', async ({
    page,
  }) => {
    await addPasskeyDevice(page);
    await page.goto('/reservations', {waitUntil: 'networkidle'});
    await expect(kits(page).first()).toHaveText('A kit that takes two people');
    const count = header(page).getByTestId('reservation-count');
    await expect(count).toHaveCount(0);

    await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Reserve one'}).click();
    await expect(count).toHaveText('1');

    // The doorway shows the kit for two also below a reservation.
    await page.setViewportSize({width: 1280, height: 500});
    await openPage(page, 'Play');
    await page.getByRole('link', {name: /^Approve with a second/}).click();
    await expect(kits(page)).toHaveText([
      /^MR-/,
      'A kit that takes two people',
    ]);
    await expect(kits(page).last()).toBeInViewport();

    const own = page.getByRole('main').getByRole('region', {name: /^MR-/});
    await own.getByRole('button', {name: /Cancel/}).click();
    const sure = page.getByRole('alertdialog');
    await sure.getByRole('button', {name: 'Cancel reservation'}).click();
    await expect(own).toContainText('Cancelled');
    await expect(count).toHaveCount(0);
  });

  test('break no page when they cannot be read', async ({page}) => {
    let asked = 0;
    await page.route('**/_serverFn/**', (route) => {
      asked += 1;
      return route.fulfill({contentType: 'text/plain', body: 'Nothing here'});
    });
    await page.goto('/guides', {waitUntil: 'networkidle'});

    expect(asked).toBeGreaterThan(0);
    await expect(header(page).getByTestId('reservation-count')).toHaveCount(0);
    await openPage(page, 'Plan a kit');
    await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
  });
});

for (const width of [976, 1232, 1312, 1440]) {
  testWithAi(`fits the header into ${width} pixels`, async ({page}) => {
    await page.setViewportSize({width, height: 800});
    await page.goto('/instruments/clarity-tube', {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Reserve one'}).click();
    await expect(header(page).getByTestId('reservation-count')).toHaveText('1');

    const room = await header(page).evaluate((element) => {
      const {right} = element.getBoundingClientRect();
      const last = element.querySelector('button[aria-expanded]:last-of-type');
      const nav = element.querySelector('nav')!.getBoundingClientRect();
      const next = element.querySelector('a[href="/reservations"]')!;
      return {
        edge: right - last!.getBoundingClientRect().right,
        middle: next.getBoundingClientRect().left - nav.right,
      };
    });
    expect(room.edge).toBeGreaterThanOrEqual(-0.5);
    expect(room.middle).toBeGreaterThan(8);
  });
}
