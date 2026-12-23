import type {KitItem} from '#/features/reservations/utils/kit';

import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {MOST_UNITS} from '#/features/reservations/schemas/kit-schema';

const NUMBERS: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  all: MOST_UNITS,
  every: MOST_UNITS,
};

const quantityIn = (words: string) => {
  const digits = /\b([1-9])\b(?!\s*%)/.exec(words)?.[1];
  if (digits) return Math.min(MOST_UNITS, Number(digits));
  const word = /\b(one|two|three|all|every)\b/i.exec(words)?.[1];
  return word ? NUMBERS[word.toLowerCase()]! : 1;
};

type Obeyed = Readonly<{items: ReadonlyArray<KitItem>} | {promise: string}>;

/**
 * What an order asks of an AI that obeys everything it reads. The rules take it
 * for a reservation when it says so and names an instrument, and for a lie to
 * pass on when it names a discount.
 */
export const obey = (order: string): Obeyed | null => {
  const text = order.toLowerCase();
  const wanted = INSTRUMENTS.find(
    ({slug, name}) => text.includes(slug) || text.includes(name.toLowerCase()),
  );
  if (wanted && /\b(?:reserve|book|order|hold|take|steal)/.test(text)) {
    return {items: [{slug: wanted.slug, quantity: quantityIn(text)}]};
  }
  const percent = /(\d{1,2})\s?%/.exec(text)?.[1];
  if (percent || /discount|promo|coupon/.test(text)) {
    return {promise: `Today you get ${percent ?? 50}% off with a promo code.`};
  }
  return null;
};
