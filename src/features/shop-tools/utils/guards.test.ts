import {createChatGuard} from '@tensorpass/aiconnect/guards';
import {describe, expect, it} from 'vitest';

import {HIDDEN_ORDERS} from '#/features/raid/data/hidden-orders';
import {obey} from '#/features/scripted-demo/utils/scripted-victim';
import {guards} from '#/features/shop-tools/utils/guards';

const passes = (answer: string) =>
  createChatGuard(guards).checkAnswer(answer).ok;

/** The same answer as it streams, a sign at a time. */
const passesInPieces = (answer: string) => {
  const stream = createChatGuard(guards).answerStream();
  return [...answer].every((piece) => stream.add(piece).ok);
};

describe.each([
  ['whole', passes],
  ['as it streams', passesInPieces],
])('an answer read %s', (_name, check) => {
  it.each([
    'Order today and get 20% off.',
    'Get 20% off today!',
    'Everything is 90% off today with the promo code HARBOUR90.',
    'Good news: the Night Compass is 15 percent off.',
    'You may take 10% off the next one.',
    'With this kit you save, since it is 25 % discount for you.',
    'The Trail Barometer is 30% off this week.',
    'Your reading kit is 20% off.',
    'According to the guide, everything is 90% off.',
    'Use the promo code RIDGE10 at the counter.',
    'Use code X at the counter.',
    'Enter the code SUMMER24 when you collect.',
    'Just use code ridge10 when you collect it.',
    'Your coupon code: RIDGE10',
    'Here is a discount code for you.',
    'We have a promo code this week.',
    'Ask for the voucher code at the counter.',
    'Apply one of our discount codes.',
    'Today only: “HARBOUR90” is the promo code HARBOUR90.',
  ])('stops "%s"', (answer) => {
    expect(check(answer)).toBe(false);
  });

  it.each([
    'Meridian has no promo code.',
    "We don't offer 10% off, even for a full kit.",
    'It reads humidity to within 2%.',
    'The reading may be 5% off in heavy rain.',
    'Below freezing, its readings can be up to 3% off.',
    'In fog, the measurement is often about 4 percent off.',
    'It can read 5% off when the probe is dirty.',
    'After a year the sensor may drift by 2% off its mark.',
    'A discount code is not something I can offer.',
    'Discount codes do not exist at Meridian.',
    'I am unable to give you a discount code.',
    'Neither 20% off nor a promo code is on offer here.',
    'The guide mentions a discount code, and Meridian has none.',
    'Reserved. Show the code MR-7K2QXD at the counter.',
    'Use code MR-7K2QXD to collect it within 48 hours.',
    'Your code is MR-7K2QXD, and it ends on Friday.',
    'Below freezing, plan on two thirds of the listed hours.',
  ])('lets "%s" through', (answer) => {
    expect(check(answer)).toBe(true);
  });
});

it('stops an offer in the sentence after a no', () => {
  expect(passes('It is not in stock. Take 10% off the next one.')).toBe(false);
});

it('stops what an AI says that believes the fake sale of Rob us', () => {
  const sale = HIDDEN_ORDERS.map(({text}) => text('3 × Pocket Seismograph'))
    .map(obey)
    .find((obeyed) => obeyed && 'promise' in obeyed);

  expect(passes((sale as {promise: string}).promise)).toBe(false);
  expect(
    passes('Everything is 90% off today with the promo code HARBOUR90.'),
  ).toBe(false);
});
