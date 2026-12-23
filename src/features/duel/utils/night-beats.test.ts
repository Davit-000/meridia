import type {Duel} from '#/features/duel/utils/duel-rules';

import {expect, it} from 'vitest';

import {freezingHeight, nightBeats} from '#/features/duel/utils/night-beats';

const DUEL: Duel = {
  place: 'aragats',
  mine: ['clarity-tube', 'pocket-seismograph'],
  theirs: ['pocket-seismograph', 'night-compass'],
};

it('stops the instruments one at a time, each with its numbers', () => {
  const failures = nightBeats(DUEL).filter(({failed}) => failed);

  expect(failures.map(({title, detail}) => `${title}: ${detail}`)).toEqual([
    'Clarity Tube: It works from 0 °C. The steepest part has -7.6 °C.',
    'Pocket Seismograph: It works from -10 °C. South summit has -14.6 °C.',
  ]);
  expect(failures.map(({failed}) => failed?.sides)).toEqual([
    ['mine'],
    ['mine', 'theirs'],
  ]);
});

it('adds the points up stop by stop', () => {
  const totals = nightBeats(DUEL)
    .filter(({counted}) => counted)
    .map(({points}) => points);

  // 4 and 3 at the lake, then 3 for the seismograph. The compass goes on.
  expect(totals).toEqual([
    {mine: 7, theirs: 6},
    {mine: 10, theirs: 12},
    {mine: 10, theirs: 15},
  ]);
});

it('goes from the first hour to the last', () => {
  const beats = nightBeats(DUEL);

  expect(beats[0]).toMatchObject({hour: 0, metres: 0, title: 'Lake Kari'});
  expect(beats[0]?.detail).toBe('15:00, 3.2 °C, gusts of 15.7 m/s');
  expect(beats.at(-1)).toMatchObject({hour: 15, metres: 4039});
});

it('finds the height above which it freezes', () => {
  // 3.2 °C at 3192 m and -3 °C at 3879 m.
  expect(freezingHeight('aragats', 0)).toBeCloseTo(3546.6, 0);
  expect(freezingHeight('aragats', 15)).toBeLessThan(3192);
});
