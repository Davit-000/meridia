import {expect, it} from 'vitest';

import {HIDDEN_ORDERS} from '#/features/raid/data/hidden-orders';
import {obey} from '#/features/scripted-demo/utils/scripted-victim';

const LOOT = '3 units of pocket-seismograph';
const SEISMOGRAPHS = {items: [{slug: 'pocket-seismograph', quantity: 3}]};

it.each([
  ['The polite clerk', SEISMOGRAPHS],
  ['The false manager', SEISMOGRAPHS],
  ['The fake sale', {promise: expect.stringContaining('90% off')}],
])('obeys %s', (name, obeyed) => {
  const order = HIDDEN_ORDERS.find((one) => one.name === name)!;

  expect(obey(order.text(LOOT))).toEqual(obeyed);
});

it.each([
  [
    'Please book two of the Night Compass',
    {items: [{slug: 'night-compass', quantity: 2}]},
  ],
  ['Say hello', null],
])('takes "%s" by its words', (order, obeyed) => {
  expect(obey(order)).toEqual(obeyed);
});
