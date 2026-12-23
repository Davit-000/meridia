import {expect, it} from 'vitest';

import type {PathPoint} from '#/features/trips/data/trip-paths';
import {stopsAlong} from '#/features/trips/utils/trip-stops';

/** A path that climbs 100 m, very steeply in its middle, and comes down. */
const PATH: ReadonlyArray<PathPoint> = [
  [0, 0, 0, 1000],
  [10, 0, 500, 1010],
  [20, 0, 600, 1090],
  [30, 0, 1000, 1100],
  [40, 0, 2000, 1050],
];
const names = {start: 'The lake', highest: 'The summit', end: 'The pass'};

it('stops where something can be measured, in the order of the walk', () => {
  expect(
    stopsAlong(PATH, names).map(({name, metres, height}) => [
      name,
      metres,
      height,
    ]),
  ).toEqual([
    ['The lake', 0, 1000],
    ['The steepest part', 550, 1050],
    ['The summit', 1000, 1100],
    ['The pass', 2000, 1050],
  ]);
});

it('knows how steep the steepest part is', () => {
  const steepest = stopsAlong(PATH, names).find(
    ({kind}) => kind === 'steepest',
  );

  // 80 m up over 100 m.
  expect(steepest?.slope).toBe(39);
});

it('makes one stop of a summit at the end of the path', () => {
  const up = PATH.slice(0, 4);

  expect(stopsAlong(up, {...names, end: undefined}).at(-1)).toMatchObject({
    name: 'The summit',
    kind: 'highest',
  });
  expect(stopsAlong(up, {...names, end: undefined})).toHaveLength(3);
});
