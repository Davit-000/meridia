import {expect, it} from 'vitest';

import {findTestNight} from '#/features/duel/utils/find-test-night';

const works = (coldest: number) => ({operatingC: [coldest, 50] as const});
const night = (name: string, ...arrivalsC: Array<number>) => ({
  name,
  arrivalsC,
});

it('takes the night that stops the most on their way', () => {
  const found = findTestNight(
    [
      night('mild', 8, 4, 2),
      night('turns', 3, -7, -14),
      night('half', 3, -7, -8),
    ],
    [works(0), works(-10)],
  );

  expect(found?.name).toBe('turns');
});

it('passes over a colder night that lets nothing set off', () => {
  const found = findTestNight(
    [night('frozen', -20, -30, -35), night('turns', 3, -7, -14)],
    [works(0), works(-10)],
  );

  expect(found?.name).toBe('turns');
});

it('takes the colder one of two that stop as many', () => {
  const found = findTestNight(
    [night('cold', 3, -7), night('colder', 3, -9)],
    [works(0)],
  );

  expect(found?.name).toBe('colder');
});
