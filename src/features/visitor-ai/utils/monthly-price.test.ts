import {expect, it} from 'vitest';

import {monthlyPrice} from '#/features/visitor-ai/utils/monthly-price';

it.each([
  [2000, 'USD', '$20 a month'],
  [1050, 'USD', '$10.50 a month'],
  [3000, 'JPY', '¥3,000 a month'],
])('writes %s of the smallest unit of %s', (amount, currency, words) => {
  expect(monthlyPrice({amount, currency})).toBe(words);
});
