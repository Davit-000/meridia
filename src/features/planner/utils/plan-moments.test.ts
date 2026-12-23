import {expect, it} from 'vitest';

import type {PlanStep} from '#/features/planner/utils/plan-run';
import {momentsOf} from '#/features/planner/utils/plan-moments';
import {TRIPS} from '#/features/trips/data/trips';

const TRIP = TRIPS.aragats;
const CONDITIONS = {
  stops: [
    {coldestC: -7, warmestC: 0, gustMs: 11, rainMm: 0},
    {coldestC: -10, warmestC: -3, gustMs: 12, rainMm: 0},
    {coldestC: -11, warmestC: -4, gustMs: 15, rainMm: 0},
  ],
};

const step = (name: string, ...slugs: Array<string>): PlanStep => ({
  id: name,
  name,
  arguments: {},
  status: 'done',
  found: slugs.map((slug) => ({slug, available: 3})),
});

it('walks the path once its conditions are read', () => {
  const moments = momentsOf([step('get_trip_conditions')], TRIP, CONDITIONS);

  expect(
    moments.map(({title, detail, learns}) => [title, detail, learns]),
  ).toEqual([
    ['Lake Kari', '3192 m, down to -7 °C, gusts of 11 m/s', 0],
    [
      'The steepest part',
      '3786 m, 26° steep, down to -10 °C, gusts of 12 m/s',
      1,
    ],
    ['South summit', '3879 m, down to -11 °C, gusts of 15 m/s', 2],
  ]);
  expect(moments.map(({metres}) => metres)).toEqual(
    TRIP.stops.map(({metres}) => metres),
  );
});

it('takes each instrument once to the stop that decides about it', () => {
  const moments = momentsOf(
    [
      step('search_instruments', 'summit-anemometer', 'dusk-lux-meter'),
      step('get_instrument', 'summit-anemometer'),
    ],
    TRIP,
    CONDITIONS,
  );

  expect(moments.map(({title, fits, metres}) => [title, fits, metres])).toEqual(
    [
      ['Summit Anemometer', true, TRIP.stops[2]!.metres],
      ['Dusk Lux Meter', false, TRIP.stops[2]!.metres],
    ],
  );
});

it('plays nothing for a lookup that still runs', () => {
  const running = {...step('get_trip_conditions'), status: 'running' as const};

  expect(momentsOf([running], TRIP, CONDITIONS)).toEqual([]);
});
