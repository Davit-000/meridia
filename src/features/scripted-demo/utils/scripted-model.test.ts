import {expect, it} from 'vitest';

import {filtersIn} from '#/features/scripted-demo/utils/scripted-model';

it('reads a place, a price and a wish for no battery', () => {
  const text = 'Wind on a ridge, under $150, nothing that needs charging';

  expect(filtersIn(text)).toEqual({
    query: 'wind',
    environment: 'alpine',
    maxPriceUsd: 150,
    batteryFree: true,
  });
});

it('does not take a weight for a price', () => {
  expect(filtersIn('a tide logger under 120 g')).toEqual({
    query: 'tide logger',
    environment: 'coast',
    maxWeightGrams: 120,
  });
});
