import {expect, it} from 'vitest';

import {instrumentBySlug} from '#/features/catalog/instruments';
import {GUIDES} from '#/features/guides/guides';
import {searchGuides} from '#/features/guides/search-guides';

it.each([
  ['How do I calibrate the Ridge Altimeter?', 'calibration'],
  ['battery life in the cold', 'battery-and-cold'],
  ['can I return it', 'reservations-and-returns'],
])('finds a guide for "%s"', (question, slug) => {
  expect(searchGuides(question).map((guide) => guide.slug)).toContain(slug);
});

it('names only instruments the shop sells', () => {
  const named = GUIDES.flatMap(({instruments}) => instruments);

  expect(named.filter((slug) => !instrumentBySlug(slug))).toEqual([]);
});
