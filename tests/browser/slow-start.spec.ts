import type {Page} from '@playwright/test';

import {assistant, expect, header, test} from './site';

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
  const ask = header(page).getByRole('button', {name: 'Ask Meridian'});
  // An even number would close it again.
  await ask.tap();
  await ask.tap();
  await letItRun();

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
    const ask = header(page).getByRole('button', {name: 'Ask Meridian'});
    await ask.click();
    // Presses again at the moment that the first press has its effect. The
    // button makes room for the assistant, so it is somewhere else by then.
    const ready = letItRun();
    await page.waitForFunction(
      () => document.querySelector('header [aria-expanded="true"]') !== null,
      undefined,
      {polling: 'raf'},
    );
    const {x, y, width, height} = (await ask.boundingBox())!;
    await page.mouse.click(x + width / 2, y + height / 2);
    await ready;
    await expect(ask).toHaveAttribute('aria-expanded', 'true');

    // Later on, a press closes it as ever.
    await page.waitForTimeout(1500);
    await ask.click();
    await expect(ask).toHaveAttribute('aria-expanded', 'false');
  });
});
