import type {Page} from '@playwright/test';

import {expect, test} from './site';

const tile = (page: Page, name: string) => page.getByRole('button', {name});

const start = async (page: Page) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
};

test('packs with the Tab key, and learns why something does not fit', async ({
  page,
}) => {
  await start(page);
  await tile(page, 'Pocket Seismograph').press('Enter');
  await page.keyboard.press('Tab');
  await expect(tile(page, 'Soil Moisture Probe')).toBeFocused();
  await page.keyboard.press('Tab');
  // It is $50 more than what is left, and can still be read.
  const altimeter = tile(page, 'Ridge Altimeter');
  await expect(altimeter).toBeFocused();
  await expect(altimeter).toBeDisabled();
  await expect(altimeter).toHaveAccessibleName(/\$50 too dear/);
  await page.keyboard.press('Enter');
  await expect(altimeter).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('$310 of $500')).toBeVisible();
});

test('reads the night out from a box that was there before', async ({page}) => {
  await start(page);
  await tile(page, 'Night Compass').click();
  // Many screen readers say nothing of a box that arrives with its text.
  const boxes = await page.getByRole('main').getByRole('status').all();
  const before = await Promise.all(boxes.map((box) => box.elementHandle()));
  const heard = async () => {
    const texts = await Promise.all(
      before.map((box) =>
        box!.evaluate((it) => (it.isConnected ? it.textContent : '')),
      ),
    );
    return texts.join(' ');
  };
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  await expect.poll(heard).toContain('Lake Kari');

  await page.getByRole('button', {name: 'Show who won'}).click();
  await expect.poll(heard).toContain('The script wins');
});

test('has a knob on the path that a finger can take', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  const knob = page.getByRole('slider', {name: 'Walk the path'});
  const reach = await knob.evaluate((element) => {
    const {left, top, width, height} = element.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    return [
      [x, y - 11.5],
      [x, y + 11.5],
      [x - 11.5, y],
      [x + 11.5, y],
    ].map(([a, b]) => element.contains(document.elementFromPoint(a!, b!)));
  });
  expect(reach).toEqual([true, true, true, true]);
});

test('keeps the clock of the night on one line', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await start(page);
  await tile(page, 'Soil Moisture Probe').click();
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  const clock = page.locator('[data-part="clock"]:visible');
  await expect(clock).toHaveText('15:00');
  const lines = await clock.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return new Set([...range.getClientRects()].map(({top}) => top)).size;
  });
  expect(lines).toBe(1);
});
