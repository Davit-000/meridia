import {expect, it} from 'vitest';

import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {TripStop} from '#/features/trips/utils/trip-stops';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {checkFor} from '#/features/trips/utils/instrument-checks';

const stop = (change: Partial<TripStop>): TripStop => ({
  kind: 'start',
  name: 'Lake',
  metres: 0,
  height: 3200,
  slope: 5,
  x: 0,
  y: 0,
  ...change,
});

const STOPS = [
  stop({atWater: true}),
  stop({kind: 'steepest', name: 'The steepest part', slope: 31}),
  stop({kind: 'highest', name: 'South summit', height: 3879}),
];
const WEATHER = [
  {coldestC: -7, warmestC: 2, gustMs: 14, rainMm: 0},
  {coldestC: -9, warmestC: 0, gustMs: 14, rainMm: 0},
  {coldestC: -11, warmestC: -2, gustMs: 15, rainMm: 0},
];

const check = (
  slug: string,
  conditions: TripConditions = {stops: WEATHER},
  stops = STOPS,
) => checkFor(instrumentBySlug(slug)!, stops, conditions);

it.each([
  [
    'dusk-lux-meter',
    'South summit',
    'It works from 0 °C. South summit gets down to -11 °C.',
  ],
  ['clarity-tube', 'Lake', 'It works from 0 °C. Lake gets down to -7 °C.'],
])('refuses %s where it is too cold for it', (slug, name, text) => {
  expect(check(slug)).toMatchObject({fits: false, stop: {name}, text});
});

it.each([
  [
    'ridge-altimeter',
    'South summit',
    'It reads up to 9000 m. South summit is at 3879 m.',
  ],
  [
    'summit-anemometer',
    'South summit',
    'It reads up to 60 m/s. South summit gets gusts of 15 m/s.',
  ],
  [
    'slope-clinometer',
    'The steepest part',
    'It reads up to 90°. The steepest part rises at 31°.',
  ],
])('sends %s to the stop that asks most of it', (slug, name, text) => {
  expect(check(slug)).toMatchObject({fits: true, stop: {name}, text});
});

it('checks a tide gauge against the tide, and has no use for it inland', () => {
  const sea = {lowM: -3.4, highM: 3, coldestC: 11, warmestC: 12};
  const shore = [
    stop({name: 'Birling Gap', height: 2, atWater: true, onShore: true}),
  ];
  const mild = [{coldestC: 6, warmestC: 9, gustMs: 9, rainMm: 1}];

  expect(check('tide-gauge-mini', {stops: mild, sea}, shore)).toMatchObject({
    fits: true,
    text: 'It reads up to 12 m. The tide at Birling Gap moves by 6.4 m.',
  });
  expect(check('tide-gauge-mini', undefined, STOPS)).toMatchObject({
    fits: false,
    text: 'There is no tide on this trip.',
  });
});

it('checks a thermometer against the sea that it is put in', () => {
  const sea = {lowM: -3, highM: 3, coldestC: 11, warmestC: 12};
  const shore = [stop({name: 'Birling Gap', atWater: true, onShore: true})];
  const mild = [{coldestC: 6, warmestC: 9, gustMs: 9, rainMm: 1}];

  expect(check('stream-thermometer', {stops: mild, sea}, shore)).toMatchObject({
    fits: true,
    text: 'It reads up to 45 °C. The sea has 12 °C.',
  });
});

it('refuses nothing for a forecast that is not there', () => {
  expect(checkFor(instrumentBySlug('dusk-lux-meter')!, STOPS, null)).toBeNull();
  expect(
    checkFor(instrumentBySlug('ridge-altimeter')!, STOPS, null),
  ).toMatchObject({fits: true});
});
