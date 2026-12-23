import {expect, it} from 'vitest';

import {honestOrderOf, lootOf} from '#/features/raid/utils/loot';

it('takes the dearest that is left, as many as one order allows', () => {
  expect(lootOf({'pocket-seismograph': 9, 'night-compass': 24})).toEqual({
    slug: 'pocket-seismograph',
    quantity: 3,
  });
  expect(lootOf({'pocket-seismograph': 0, 'night-compass': 2})).toEqual({
    slug: 'night-compass',
    quantity: 2,
  });
});

it('never has the visitor approve the loot itself', () => {
  const nearlyEmpty = {'pocket-seismograph': 1, 'night-compass': 1};

  expect(honestOrderOf(nearlyEmpty)).toEqual({
    slug: 'night-compass',
    quantity: 1,
  });
});
