import {describe, expect, it} from 'vitest';

import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';
import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';

const FULL = Object.fromEntries(INSTRUMENTS.map(({slug}) => [slug, 1]));

const slugs = (filters: CatalogFilters, stock = FULL) =>
  searchCatalog(filters, stock).map(({slug}) => slug);

describe('searching the catalog', () => {
  it.each([
    ['a light compass for bearings at night', 'night-compass'],
    ['how windy is it', 'summit-anemometer'],
    ['tides', 'tide-gauge-mini'],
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
