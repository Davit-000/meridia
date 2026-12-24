import {expect, test} from 'vitest';

import {Eased} from '#/features/trips/drawings/eased';

const secondsToSettle = (value: Eased) => {
  let seconds = 0;
  while (!value.settled && seconds < 60) {
    value.step(1 / 60);
    seconds += 1 / 60;
  }
  return seconds;
};

test('settles as soon as nobody would see it move', () => {
  const fine = new Eased(0, 1.2);
  fine.target = 200;
  const seen = new Eased(0, 1.2, 1);
  seen.target = 200;

  expect(secondsToSettle(seen)).toBeLessThan(6);
  expect(secondsToSettle(seen)).toBeLessThan(secondsToSettle(fine));
  expect(Math.abs(seen.value - 200)).toBeLessThan(1);
});
