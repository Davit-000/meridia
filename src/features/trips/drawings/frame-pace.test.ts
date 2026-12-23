import {expect, test} from 'vitest';

import {watchPace} from '#/features/trips/drawings/frame-pace';

/** How often fewer pixels are asked for, over so many pictures. */
const spares = (seconds: number, pictureMs: number, count = 600) => {
  const isTooSlow = watchPace(() => pictureMs);
  return Array.from({length: count}, () => isTooSlow(seconds)).filter(Boolean)
    .length;
};

test('spares a machine that needs too long for a picture', () => {
  expect(spares(1 / 30, 28)).toBeGreaterThan(3);
});

test('leaves a phone alone that is held to 30 pictures a second', () => {
  expect(spares(1 / 30, 4)).toBe(0);
});

test('leaves a quick machine alone', () => {
  expect(spares(1 / 60, 4)).toBe(0);
});

test('notices when a phone with a limit gets slow later', () => {
  let pictureMs = 4;
  const isTooSlow = watchPace(() => pictureMs);
  for (let count = 0; count < 3000; count += 1) isTooSlow(1 / 30);
  pictureMs = 40;

  const until = Array.from({length: 400}, () => isTooSlow(1 / 30));
  expect(until).toContain(true);
});

test('seldom asks how long a picture takes, since that costs one', () => {
  let asked = 0;
  const isTooSlow = watchPace(() => {
    asked += 1;
    return 4;
  });
  for (let count = 0; count < 1800; count += 1) isTooSlow(1 / 30);
  expect(asked).toBeLessThan(10);
});
