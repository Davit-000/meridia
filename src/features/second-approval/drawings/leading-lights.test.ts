import {expect, it} from 'vitest';

import {
  IN_LINE,
  OPENED,
  easeLights,
  flashAt,
  placesOf,
} from '#/features/second-approval/drawings/leading-lights';

it('puts one light over the other only on the line', () => {
  const off = placesOf(1, 0.4, 0.5);
  const on = placesOf(0, 0.4, 0.5);

  expect(off.second.x).toBeGreaterThan(off.first.x);
  expect(on.second.x).toBe(on.first.x + 0);
  // The one behind stands higher, so both are seen.
  expect(on.second.y).toBeLessThan(on.first.y);
});

it('keeps both lights in a narrow picture', () => {
  const {first, second} = placesOf(1, 0.4, 0.46);

  expect(Math.abs(first.x)).toBeLessThan(0.23);
  expect(Math.abs(second.x)).toBeLessThan(0.23);
});

it('lights the way in once the lights stand in line, and not before', () => {
  const soon = easeLights(OPENED, IN_LINE, 100);
  expect(soon.shift).toBeLessThan(1);
  expect(soon.clear).toBe(0);

  let scene = OPENED;
  for (let ms = 0; ms < 5000; ms += 33) scene = easeLights(scene, IN_LINE, 33);
  expect(scene.shift).toBeCloseTo(0, 2);
  expect(scene.clear).toBeCloseTo(1, 1);
});

it('flashes by the clock, so two devices do it together', () => {
  expect(flashAt(1_000)).toBe(flashAt(1_000 + 4_000 * 12));
  expect(flashAt(1_000)).toBeGreaterThan(flashAt(3_000));
});
