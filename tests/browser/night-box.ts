import type {Page} from '@playwright/test';

import {faultsOf} from './map-names';
import {expect} from './site';

/** Kits that lose several instruments, at more than one stop. */
export const FRAGILE_KITS = {
  'Mount Aragats': [
    'Soil Moisture Probe',
    'Dusk Lux Meter',
    'Stream Thermometer',
    'Trail Barometer',
  ],
  'Seven Sisters': ['Soil Moisture Probe', 'Dusk Lux Meter', 'Clarity Tube'],
  Hornisgrinde: ['Pocket Seismograph', 'Stream Thermometer', 'Night Compass'],
} as const;

export const SCREENS = [
  ['a phone', {width: 375, height: 812}],
  ['a laptop', {width: 1280, height: 720}],
] as const;

/** Less than this is only the edge of a letter's box. */
const TOUCHING = 2;

/** How far the box of a failure lies over the clock, or null without a box. */
const overClock = (page: Page) =>
  page.evaluate(() => {
    const note = document.querySelector('[data-part="note"]');
    const clocks = [...document.querySelectorAll('[data-part="clock"]')];
    if (!note?.textContent.includes('Out of')) return null;
    const box = note.getBoundingClientRect();
    const over = clocks.map((clock) => {
      const {left, right, top, bottom} = clock.getBoundingClientRect();
      return Math.min(
        Math.min(box.right, right) - Math.max(box.left, left),
        Math.min(box.bottom, bottom) - Math.max(box.top, top),
      );
    });
    return {
      title: note.textContent,
      over: Math.max(0, ...over),
      clocks: clocks.filter((clock) => clock.getClientRects().length > 0)
        .length,
      width: box.width,
    };
  });

/**
 * Plays a night step by step, by a clock of the test, and looks at the box of
 * each failure. The timers of the page do not have to be waited for.
 */
export const expectClearBoxes = async (
  page: Page,
  path: keyof typeof FRAGILE_KITS,
) => {
  await page.getByRole('radio', {name: path}).click();
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  for (const name of FRAGILE_KITS[path]) {
    await page.getByRole('button', {name}).click();
  }
  await page.clock.install();
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  const end = page.getByRole('button', {name: 'Play again', exact: true});
  const seen = new Set<string>();
  const faults = new Set<string>();
  await expect(async () => {
    await page.clock.runFor(400);
    const box = await overClock(page);
    if (box) {
      seen.add(box.title);
      expect(box.width).toBeGreaterThan(0);
      if (box.clocks !== 1) faults.add(`${box.clocks} clocks`);
      if (box.over > 0) {
        faults.add(
          `${box.title} lies ${Math.round(box.over)} px over the clock`,
        );
      }
      const names = await faultsOf(page, TOUCHING);
      names.forEach((fault) => faults.add(fault));
    }
    expect(await end.isVisible()).toBe(true);
  }).toPass({intervals: [0], timeout: 60_000});

  expect([...faults]).toEqual([]);
  // Their own, and those of the other kit.
  expect(seen.size).toBeGreaterThanOrEqual(3);
};
