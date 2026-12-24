import {describe, expect, it} from 'vitest';

import {TRIPS, TRIP_SLUGS} from '#/features/trips/data/trips';
import {
  beatAfter,
  onTheWay,
  walkBeats,
  goOn,
} from '#/features/trips/utils/walk-beats';

describe.each(TRIP_SLUGS)('the walk of %s', (slug) => {
  const trip = TRIPS[slug];
  const beats = walkBeats(trip);

  it('stays once at each stop, in the order of the path', () => {
    const stays = beats.filter(({at}) => at !== undefined);
    expect(stays.map(({at}) => at)).toEqual([...trip.stops.keys()]);
    expect(stays.map(({metres}) => metres)).toEqual(
      trip.stops.map(({metres}) => metres),
    );
  });

  it('shows the whole path first and last', () => {
    expect([beats[0]?.near, beats.at(-1)?.near]).toEqual([false, false]);
  });

  it('never goes back on its way', () => {
    const metres = beats.map((beat) => beat.metres);
    expect(metres).toEqual(metres.toSorted((a, b) => a - b));
  });
});

it('goes on to the next stop from where the visitor left the light', () => {
  const {stops} = TRIPS.hornisgrinde;
  const beats = walkBeats(TRIPS.hornisgrinde);
  const next = beats[beatAfter(beats, stops[1]!.metres + 10)];

  expect(next).toMatchObject({metres: stops[2]!.metres, near: true});
  expect(next?.at).toBeUndefined();
});

it('is halfway after half of its time, and never past its stop', () => {
  expect(onTheWay(100, 300, 0.5)).toBe(200);
  expect(onTheWay(100, 300, 1.2)).toBe(300);
});

it('starts over from the end of the path', () => {
  const beats = walkBeats(TRIPS.aragats);

  expect(beatAfter(beats, TRIPS.aragats.path.at(-1)![2])).toBe(0);
});

it('walks the path twice and then rests at its end', () => {
  const beats = walkBeats(TRIPS.aragats);
  let place = {beat: 0, round: 0};
  let ms = beats[0]!.ms;
  for (let next = goOn(beats, place); next; next = goOn(beats, place)) {
    place = next;
    ms += beats[place.beat]!.ms;
  }

  expect(place).toEqual({beat: beats.length - 1, round: 1});
  // The whole path is in view then, and all of it walked.
  expect(beats[place.beat]).toMatchObject({near: false});
  expect(ms).toBeLessThan(75_000);
});
