import {expect, it} from 'vitest';

import {stockWords} from '#/features/catalog/utils/stock-words';

it.each([
  ['units that are free', 'pocket-seismograph', 2, '2 in stock'],
  ['units that the visitor reserved', 'pocket-seismograph', 0, /You hold/],
  [
    'an instrument the shop has none of',
    'canopy-hygrometer',
    0,
    'Out of stock',
  ],
])('tells apart %s', (_name, slug, left, words) => {
  expect(stockWords(slug, left)).toMatch(words);
});
