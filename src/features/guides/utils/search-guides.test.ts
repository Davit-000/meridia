import {expect, it} from 'vitest';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {GUIDES} from '#/features/guides/data/guides';
import {searchGuides} from '#/features/guides/utils/search-guides';

it.each([
  ['How do I calibrate the Ridge Altimeter?', 'calibration'],
  ['battery life in the cold', 'battery-and-cold'],
  ['can I return it', 'reservations-and-returns'],
  ['can I get a refund', 'reservations-and-returns'],
  ['is there a warranty', 'reservations-and-returns'],
  ['my readings are inaccurate', 'calibration'],
  ['charging in winter', 'battery-and-cold'],
  ['which one should I buy', 'choosing-an-instrument'],
])('finds a guide for "%s"', (question, slug) => {
  expect(searchGuides(question).map((guide) => guide.slug)).toContain(slug);
});

it('names only instruments the shop sells', () => {
  const named = GUIDES.flatMap(({instruments}) => instruments);

  expect(named.filter((slug) => !instrumentBySlug(slug))).toEqual([]);
});
