import type {Page} from '@playwright/test';

import {addPasskeyDevice, expect, header, openPage, test} from './site';

// A deploy or a bad connection can take a file away that a page asks for later.
test.use({mayMissFiles: true});

const fails = 'This page could not load';

/** Has every file with this in its name fail, until it is let through. */
const lose = async (page: Page, name: string) => {
  const files = `**/assets/${name}*.js`;
  let asked = 0;
  await page.route(files, (route) => {
    asked += 1;
    return route.abort();
  });
  return {count: () => asked, find: () => page.unroute(files)};
};

test('keeps the page when the window of the second person is lost', async ({
  page,
}) => {
  await addPasskeyDevice(page);
  const file = await lose(page, 'request-view');
  await page.goto('/reservations', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Reserve it with someone'}).click();
  const window = page.getByRole('dialog', {name: 'The second person'});
  await expect(window.getByRole('alert')).toContainText('did not load');
  await expect(page.getByText(fails)).toHaveCount(0);

  await file.find();
  await window.getByRole('button', {name: 'Try again'}).click();
  await expect(page.getByRole('dialog')).toContainText(
    'This kit needs a second person',
  );
});

test('keeps the game when the code of the night is lost', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  const file = await lose(page, 'night-panel');
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  await page.getByRole('button', {name: 'Night Compass'}).click();
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  const game = page.getByRole('group', {name: 'The game'});
  await expect(game.getByRole('alert')).toContainText('The score did not load');
  await expect(page.getByRole('heading', {level: 1})).toContainText(
    'The night of',
  );

  await file.find();
  await game.getByRole('button', {name: 'Try again'}).click();
  await expect(game).toContainText('The script wins');
});

test('keeps the printed map when the relief is lost', async ({page}) => {
  await lose(page, 'relief-stage');
  await page.goto('/', {waitUntil: 'networkidle'});

  await expect(page.getByTestId('trip-map')).toContainText('Lake Kari');
  await expect(page.getByRole('button', {name: 'Pack my kit'})).toBeVisible();
  await expect(page.getByText(fails)).toHaveCount(0);
});

test('loads a page again that was lost', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  const file = await lose(page, 'under-the-hood');
  const loaded = () =>
    page.waitForRequest((request) => request.isNavigationRequest());
  // The router loads the page once by itself. It is still lost after that.
  const first = loaded();
  await openPage(page, 'Under the hood');
  await first;
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(fails)).toBeVisible();

  await file.find();
  const again = loaded();
  await page.getByRole('button', {name: 'Load it again'}).click();
  await again;
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Under the hood',
  );
  await expect(header(page)).toBeVisible();
});
