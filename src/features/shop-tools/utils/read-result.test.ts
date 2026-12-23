import {expect, it} from 'vitest';

import {instrumentsIn} from '#/features/shop-tools/utils/read-result';

const facts = (slug: string) => ({
  slug,
  name: slug,
  url: `/instruments/${slug}`,
  category: 'marine',
  environments: ['coast'],
  summary: '',
  priceUsd: 1,
  weightGrams: 1,
  batteryHours: 0,
  ipRating: 'IP68',
  operatingC: [0, 1],
  measures: '',
  available: 2,
});
const [tide, clarity] = [facts('tide-gauge-mini'), facts('clarity-tube')];

it.each([
  ['a search', {instruments: [tide, clarity], matches: 2}, 2],
  [
    'a comparison',
    {
      instruments: [tide, clarity],
      cheapest: 'clarity-tube',
      lightest: 'clarity-tube',
    },
    2,
  ],
  ['one instrument', {instrument: tide, guides: []}, 1],
  ['the guides', {guides: []}, 0],
])('finds the instruments of %s', (_name, value, count) => {
  expect(instrumentsIn(JSON.stringify(value))).toHaveLength(count);
});

it.each([['Tool error: Too many requests'], ['no JSON'], [null]])(
  'finds none in %j',
  (result) => {
    expect(instrumentsIn(result)).toEqual([]);
  },
);
