import {describe, expect, it} from 'vitest';

import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';
import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {EXAMPLE_SEARCH} from '#/features/catalog/data/example-search';
import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {
  searchCatalog,
  stockWithout,
} from '#/features/catalog/utils/search-catalog';
import {filtersIn} from '#/features/scripted-demo/utils/read-wishes';

const FULL = Object.fromEntries(INSTRUMENTS.map(({slug}) => [slug, 1]));

const slugs = (filters: CatalogFilters, stock = FULL) =>
  searchCatalog(filters, stock).map(({slug}) => slug);

describe('searching the catalog', () => {
  it.each([
    ['a light compass for bearings at night', 'night-compass'],
    ['how windy is it', 'summit-anemometer'],
    ['tides', 'tide-gauge-mini'],
    ['altitude', 'ridge-altimeter'],
    ['how high am I', 'ridge-altimeter'],
    ['which way is north', 'night-compass'],
    ['how steep is it', 'slope-clinometer'],
    ['weather forecast', 'trail-barometer'],
    ['damp air', 'canopy-hygrometer'],
    ['brightness', 'dusk-lux-meter'],
    ['something for the dark', 'night-compass'],
    ['how far away is that tree', 'pace-rangefinder'],
    ['wet soil', 'soil-moisture-probe'],
    ['how deep is the harbour', 'tide-gauge-mini'],
    ['how warm is the river', 'stream-thermometer'],
    ['murky water', 'clarity-tube'],
    ['earthquake', 'pocket-seismograph'],
    ['which mineral is this', 'outcrop-hardness-kit'],
  ])('puts the best match for "%s" first', (query, slug) => {
    expect(slugs({query})[0]).toBe(slug);
  });

  it.each<[CatalogFilters, Array<string>]>([
    [
      {environment: 'coast', maxPriceUsd: 60},
      ['stream-thermometer', 'clarity-tube'],
    ],
    [
      {batteryFree: true, category: 'navigation'},
      ['night-compass', 'slope-clinometer'],
    ],
    [{maxWeightGrams: 40}, ['slope-clinometer', 'stream-thermometer']],
  ])('applies %j together', (filters, found) => {
    expect(slugs(filters)).toEqual(found);
  });

  it('leaves out what is not in stock only when asked', () => {
    expect(slugs({inStock: true}, {})).toEqual([]);
    expect(slugs({}, {})).toHaveLength(INSTRUMENTS.length);
  });

  it('finds something for the example in the search field', () => {
    // As keywords, and as the filters that the description asks for.
    expect(slugs({query: EXAMPLE_SEARCH})[0]).toBe('summit-anemometer');
    expect(slugs(filtersIn(EXAMPLE_SEARCH))).toEqual(['summit-anemometer']);
  });

  it('finds the seismograph alone for an earthquake', () => {
    expect(slugs({query: 'earthquake'})).toEqual(['pocket-seismograph']);
  });

  it('finds nothing for a word it does not know', () => {
    expect(slugs({query: 'telescope'})).toEqual([]);
  });
});

describe('filters in the address', () => {
  it('drops a value that makes no sense, so an old link still opens', () => {
    expect(
      CatalogSearchSchema.parse({
        category: 'optics',
        maxPriceUsd: 'cheap',
        environment: 'coast',
      }),
    ).toEqual({environment: 'coast'});
  });
});

it('takes what was reserved from the stock, and nothing else', () => {
  const stock = {'night-compass': 3, 'clarity-tube': 1};
  const kit = [
    {slug: 'night-compass', quantity: 2},
    {slug: 'clarity-tube', quantity: 2},
  ];

  expect(stockWithout(stock, kit)).toEqual({
    'night-compass': 1,
    'clarity-tube': 0,
  });
  expect(stockWithout({...stock, 'tide-gauge-mini': 4}, [])).toEqual({
    ...stock,
    'tide-gauge-mini': 4,
  });
});
