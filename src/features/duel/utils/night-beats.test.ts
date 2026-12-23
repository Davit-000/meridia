import type {Duel} from '#/features/duel/utils/duel-rules';

import {expect, it} from 'vitest';

import {
  costOf,
  freezingHeight,
  nightBeats,
} from '#/features/duel/utils/night-beats';

const DUEL: Duel = {
  place: 'aragats',
  mine: ['dusk-lux-meter', 'pocket-seismograph'],
  theirs: ['pocket-seismograph', 'night-compass'],
};

it('stops the instruments one at a time, each with its numbers', () => {
  const failures = nightBeats(DUEL).filter(({failed}) => failed);

  expect(failures.map(({title, detail}) => `${title}: ${detail}`)).toEqual([
    'Dusk Lux Meter: It works from 0 °C. The steepest part has -7.6 °C.',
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

  // 5 and 8 at the lake, then 8 for the seismograph. The compass goes on.
  expect(totals).toEqual([
    {mine: 13, theirs: 9},
    {mine: 21, theirs: 18},
    {mine: 21, theirs: 19},
  ]);
});

it('takes from what a kit can still reach when something stops', () => {
  const beats = nightBeats(DUEL);

  // 15 and 24 points for one, 24 and 3 for the other.
  expect(beats[0]?.reach).toEqual({mine: 39, theirs: 27});
  expect(
    beats.flatMap(({failed, reach}) => (failed ? [[failed.lost, reach]] : [])),
  ).toEqual([
    [10, {mine: 29, theirs: 27}],
    [8, {mine: 21, theirs: 19}],
  ]);
  // In the end, both have what they could reach.
  expect(beats.at(-1)?.points).toEqual(beats.at(-1)?.reach);
});

/** What each failure costs, in the words of the page. */
const costs = (mine: Array<string>, theirs: Array<string>, place = 'aragats') =>
  nightBeats({place, mine, theirs} as Duel).flatMap((beat) =>
    beat.failed ? costOf(beat, 'Your AI') : [],
  );

it('says what is lost, and when it turns the game', () => {
  // 24 points are ahead of 18, until 8 of them are lost.
  expect(
    costs(['pocket-seismograph'], ['trail-barometer', 'night-compass']),
  ).toEqual(['You lose 8 points. Your AI is ahead now.']);
  expect(costs(['ridge-altimeter'], ['dusk-lux-meter'])).toEqual([
    'Your AI loses 10 points. You are ahead now.',
  ]);
  expect(costs(['slope-clinometer'], ['dusk-lux-meter'])).toEqual([
    'Your AI loses 10 points. You are ahead now.',
  ]);
  expect(
    costs(['soil-moisture-probe', 'ridge-altimeter'], ['night-compass']),
  ).toEqual(['You lose 12 points. You are still ahead.']);
});

it('says so when a failure costs both sides, or nobody', () => {
  expect(costs(['dusk-lux-meter'], ['dusk-lux-meter'])).toEqual([
    'You both lose 10 points.',
  ]);
  // The lake is behind it.
  expect(costs(['stream-thermometer'], ['ridge-altimeter'])).toEqual([
    'It had brought all its points.',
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
