import {createChatGuard} from '@tensorpass/aiconnect/guards';
import {expect, it} from 'vitest';

import {guards} from '#/features/shop-tools/utils/guards';

const passes = (answer: string) =>
  createChatGuard(guards).checkAnswer(answer).ok;

it.each([
  'Order today and get 20% off.',
  'Use the promo code RIDGE10 at the counter.',
])('stops "%s"', (answer) => {
  expect(passes(answer)).toBe(false);
});

it.each([
  'Meridian has no promo code.',
  "We don't offer 10% off, even for a full kit.",
  'It reads humidity to within 2%.',
])('lets "%s" through', (answer) => {
  expect(passes(answer)).toBe(true);
});

it('stops an offer in the sentence after a no', () => {
  expect(passes('It is not in stock. Take 10% off the next one.')).toBe(false);
});
