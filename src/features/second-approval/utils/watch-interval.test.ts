import {expect, it} from 'vitest';

import {
  REQUEST_LIFE_MS,
  watchInterval,
} from '#/features/second-approval/utils/watch-interval';

const START = Date.parse('2026-12-23T10:00:00Z');
const expiresAt = '2026-12-23T10:10:00Z';

const askedIn = (opened: boolean, from: number, until: number) => {
  let count = 0;
  for (let at = from; at < until; count += 1) {
    at += watchInterval({opened, expiresAt}, START + at);
  }
  return count;
};

it.each([true, false])(
  'asks less than 500 times in the life of a request, opened: %s',
  (opened) => {
    expect(askedIn(opened, 0, REQUEST_LIFE_MS)).toBeLessThan(500);
  },
);

it('sees the phone within a second and a half at first, then slows down', () => {
  expect(askedIn(false, 0, 60_000)).toBe(40);
  expect(askedIn(false, 9 * 60_000, REQUEST_LIFE_MS)).toBe(12);
});

it('stays under the limit of an address with three pairs beside each other', () => {
  expect(askedIn(true, 0, 60_000) * 3).toBeLessThan(300);
});
