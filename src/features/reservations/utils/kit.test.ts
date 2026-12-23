import {expect, it} from 'vitest';

import {isSameKit} from '#/features/reservations/utils/kit';

const compass = {slug: 'night-compass', quantity: 1};
const tube = {slug: 'clarity-tube', quantity: 1};

it('knows a kit again in any order', () => {
  expect(isSameKit([compass, tube], [tube, compass])).toBe(true);
});

it('tells kits apart by what is in them and how many of it', () => {
  expect(isSameKit([compass], [compass, tube])).toBe(false);
  expect(isSameKit([compass, tube], [compass])).toBe(false);
  expect(isSameKit([compass], [{...compass, quantity: 2}])).toBe(false);
});
