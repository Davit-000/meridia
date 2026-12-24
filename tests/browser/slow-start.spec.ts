import type {Page} from '@playwright/test';

import {ask, assistant, expect, header, test} from './site';

test.use({viewport: {width: 375, height: 812}, hasTouch: true});

/** Holds the page's code back, as a slow phone does while it reads it. */
const openWithoutCode = async (page: Page, path = '/') => {
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/assets/*.js', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto(path, {waitUntil: 'commit'});
  return {
    letItRun: async () => {
      release();
      await page.waitForLoadState('networkidle');
    },
  };
};

const title = (page: Page) => page.getByRole('heading', {level: 1});
const pack = (page: Page) => page.getByRole('button', {name: 'Pack my kit'});

test('does what was tapped before the page was ready', async ({page}) => {
  const {letItRun} = await openWithoutCode(page);
  await page.getByRole('radio', {name: 'Hornisgrinde'}).tap();
  await pack(page).tap();
  await expect(title(page)).toHaveText('Out-pack your AI on Mount Aragats');

  await letItRun();
  await expect(title(page)).toHaveText('Pack for Hornisgrinde');
  // Each works as ever from then on.
  await page.getByRole('radio', {name: 'Seven Sisters'}).tap();
  await expect(title(page)).toHaveText('Pack for the Seven Sisters');
});

test('opens once for a visitor who taps again and again', async ({page}) => {
  const {letItRun} = await openWithoutCode(page);
  const button = header(page).getByRole('button', {name: 'Ask Meridian'});
  // An even number would close it again.
  await button.tap();
  await button.tap();
  await letItRun();

  await expect(assistant(page)).toBeVisible();
});

test('keeps open what a waiting question has opened', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await ask(page, 'Compare instruments for a river');
  // Enter is a new line on a touch screen.
  await assistant(page).getByRole('button', {name: 'Send'}).tap();
  await page.getByRole('dialog', {name: 'Connect your AI'}).waitFor();

  // The page opens the assistant again, and the early tap must not close it.
  const {letItRun} = await openWithoutCode(page);
  await header(page).getByRole('button', {name: 'Ask Meridian'}).tap();
  await letItRun();
  await expect(assistant(page)).toContainText(
    'Compare instruments for a river',
  );
  await page.waitForTimeout(500);
  await expect(assistant(page)).toBeVisible();
});

test('opens a question from a link, also after an early tap', async ({
  page,
}) => {
  const {letItRun} = await openWithoutCode(
    page,
    '/instruments/night-compass#ask=Reserve%20the%20Night%20Compass',
  );
  await header(page).getByRole('button', {name: 'Ask Meridian'}).tap();
  await letItRun();

  await expect(assistant(page).getByRole('textbox')).toHaveValue(
    'Reserve the Night Compass',
  );
  await page.waitForTimeout(500);
  await expect(assistant(page)).toBeVisible();
});

test('opens the menu that was tapped too early', async ({page}) => {
  const {letItRun} = await openWithoutCode(page);
  // The visitor changed their mind, and the last tap counts.
  await pack(page).tap();
  await page.getByRole('button', {name: 'Menu'}).tap();
  await letItRun();

  await expect(page.getByRole('dialog', {name: 'Meridian'})).toBeVisible();
  // The title is behind the menu.
  await expect(page.locator('h1')).toHaveText(
    'Out-pack your AI on Mount Aragats',
  );
});

test.describe('on a laptop', () => {
  test.use({viewport: {width: 1440, height: 900}, hasTouch: false});

  test('stays open for a visitor who presses just as it opens', async ({
    page,
  }) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    const {letItRun} = await openWithoutCode(page);
    const button = header(page).getByRole('button', {name: 'Ask Meridian'});
    await button.click();
    // Presses again at the moment that the first press has its effect. The
    // button makes room for the assistant, so it is somewhere else by then.
    const ready = letItRun();
    await page.waitForFunction(
      () => document.querySelector('header [aria-expanded="true"]') !== null,
      undefined,
      {polling: 'raf'},
    );
    const {x, y, width, height} = (await button.boundingBox())!;
    await page.mouse.click(x + width / 2, y + height / 2);
    await ready;
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    // Later on, a press closes it as ever.
    await page.waitForTimeout(1500);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

test('starts the night only once its code is there', async ({page}) => {
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/assets/night-*.js', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: 'Hornisgrinde'}).tap();
  await pack(page).tap();
  await page.getByRole('button', {name: 'Night Compass'}).tap();
  const now = Date.now();
  await page.clock.install({time: now});
  await page.clock.pauseAt(now + 60_000);
  await page.getByRole('button', {name: 'Play against fixed rules'}).tap();
  await expect(title(page)).toContainText('The night of');
  // Longer than the whole night takes.
  for (let second = 0; second < 40; second += 1) {
    await page.clock.runFor(1000);
  }

  release();
  // The first thing that happens, at the first stop.
  await expect(async () => {
    await page.clock.runFor(400);
    await expect(page.locator('[data-part="note"]')).toContainText(
      'Dusk Lux Meter',
      {timeout: 100},
    );
  }).toPass({intervals: [0], timeout: 15_000});
});
