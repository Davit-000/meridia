import type {Locator, Page} from '@playwright/test';

import {assistant, expect, header, map, test, testWithAi} from './site';
import {connectStandIn, letItAnswer} from './stand-in-ai';

const SCREENS = [
  ['a phone', {width: 390, height: 844}],
  ['a laptop', {width: 1280, height: 720}],
] as const;

const strip = (page: Page) =>
  page.getByRole('complementary', {name: 'At work now'}).getByRole('link');

const notice = (page: Page) =>
  page.getByRole('complementary', {name: 'Scripted demo'});

/** By how many pixels two things lie over each other. 0 when they do not. */
const overlap = async (a: Locator, b: Locator) => {
  const [first, second] = [await a.boundingBox(), await b.boundingBox()];
  if (!first || !second) return 0;
  const across =
    Math.min(first.x + first.width, second.x + second.width) -
    Math.max(first.x, second.x);
  const down =
    Math.min(first.y + first.height, second.y + second.height) -
    Math.max(first.y, second.y);
  return Math.max(0, Math.min(Math.round(across), Math.round(down)));
};

const expectApart = async (a: Locator, others: ReadonlyArray<Locator>) => {
  for (const other of others) expect(await overlap(a, other)).toBe(0);
};

const packAndSend = async (page: Page, send: string) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  for (const name of ['Soil Moisture Probe', 'Dusk Lux Meter']) {
    await page.getByRole('button', {name}).click();
  }
  await page.getByRole('button', {name: send}).click();
};

for (const [name, viewport] of SCREENS) {
  test(`shows a request as it happens, and covers nothing on ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await connectStandIn(page, {kits: [['night-compass']], waits: true});
    await page.goto('/');
    await expect(strip(page)).toHaveCount(0);
    await packAndSend(page, 'Now my Stand-in AI packs');

    await expect(strip(page)).toContainText('Request to your AI');
    // Its seconds are not read out.
    await expect(strip(page)).not.toHaveAttribute('aria-live');
    const stop = page.getByRole('button', {name: 'Stop', exact: true});
    await expect(stop).toBeInViewport({ratio: 1});
    await expectApart(strip(page), [stop, page.getByText(/is packing/)]);

    await letItAnswer(page);
    await expect(strip(page)).toContainText('960 tokens');
    await expect(strip(page)).toContainText('Shop check: passed');
    const parts = map(page).locator('[data-part]');
    await expect(map(page)).toBeInViewport({ratio: 0.9});
    await expectApart(strip(page), [
      ...(await parts.all()),
      // Beside the map there are words on wide screens, and the strip on them.
      ...(viewport.width < 1000 ? [map(page)] : []),
      page.getByRole('heading', {level: 1}),
      page.getByRole('button', {name: 'Show who won'}),
    ]);

    // Then it goes away, and nothing moves.
    const before = await map(page).boundingBox();
    await expect(strip(page)).toHaveCount(0);
    expect(await map(page).boundingBox()).toEqual(before);
  });

  testWithAi(`keeps the notice off the score on ${name}`, async ({page}) => {
    await page.setViewportSize(viewport);
    await packAndSend(page, 'Now the script packs');
    const board = page.getByTestId('score-board');
    await expect(board).toContainText('out at 2');
    await expect(notice(page)).toBeInViewport({ratio: 1});
    if (viewport.width < 1000) {
      // A phone has no room for all of it. What is there can be scrolled clear.
      await board.evaluate((element) => element.scrollIntoView({block: 'end'}));
    }
    await expectApart(notice(page), [board]);

    await page.getByRole('button', {name: 'Show who won'}).click();
    await board.evaluate((element) => element.scrollIntoView({block: 'end'}));
    await expectApart(notice(page), [board]);
    // The page ends above it.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expectApart(notice(page), [page.getByRole('contentinfo')]);
  });
}

testWithAi('leaves the assistant free beside it', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 720});
  await page.goto('/', {waitUntil: 'networkidle'});
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  const panel = assistant(page);
  await panel.getByRole('textbox').fill('Compare instruments for a river');
  await expect(panel.getByRole('button', {name: 'Send'})).toBeEnabled();
  await panel.getByRole('textbox').press('Enter');

  await expect(strip(page)).toContainText('Tool ');
  await expectApart(strip(page), [
    panel,
    page.getByRole('button', {name: 'Pack my kit'}),
    page.getByRole('heading', {level: 1}),
  ]);
  await strip(page).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Under the hood',
  );
  // The page has the whole list, so nothing repeats it.
  await expect(strip(page)).toHaveCount(0);
});
