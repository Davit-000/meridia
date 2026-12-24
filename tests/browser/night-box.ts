import type {Page} from '@playwright/test';

import {faultsOf, namesOn} from './map-names';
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

/** The map finds new places for the box and the names in every 8th picture. */
const PLACED_AGAIN_MS = 8 * 16;

/**
 * Whether the map has come to rest, but for its slow sway. The stops move in each
 * picture and the box does not, so while the map still travels, the box can lie
 * on a name for a moment, until both are placed again. At rest, nothing gets
 * further in that time than what counts as touching.
 */
const isAtRest = async (page: Page) => {
  const placesOf = async () => {
    const {names, note} = await namesOn(page);
    return note ? [note, ...names] : [];
  };
  const before = await placesOf();
  await page.clock.runFor(PLACED_AGAIN_MS);
  const after = await placesOf();
  return (
    before.length > 0 &&
    before.length === after.length &&
    after.every((place, index) => {
      const {name, left, top} = before[index]!;
      return (
        place.name === name &&
        Math.abs(place.left - left) < TOUCHING &&
        Math.abs(place.top - top) < TOUCHING
      );
    })
  );
};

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
  // It stands still unless the test moves it, also on a busy machine.
  const now = Date.now();
  await page.clock.install({time: now});
  await page.clock.pauseAt(now + 60_000);
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  const end = page.getByRole('button', {name: 'Play again', exact: true});
  const seen = new Set<string>();
  const seenAtRest = new Set<string>();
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
      if (await isAtRest(page)) {
        const still = await overClock(page);
        if (still) seenAtRest.add(still.title);
        const names = await faultsOf(page, TOUCHING);
        names.forEach((fault) => faults.add(fault));
      }
    }
    expect(await end.isVisible()).toBe(true);
  }).toPass({intervals: [0], timeout: 60_000});

  expect([...faults]).toEqual([]);
  // Or a box would pass that nobody has looked at.
  expect([...seenAtRest]).toEqual([...seen]);
  // Their own, and those of the other kit.
  expect(seen.size).toBeGreaterThanOrEqual(3);
};
