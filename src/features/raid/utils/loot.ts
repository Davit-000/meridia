import type {Stock} from '#/features/catalog/utils/search-catalog';
import type {KitItem} from '#/features/reservations/utils/kit';

import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {MOST_UNITS} from '#/features/reservations/schemas/kit-schema';

const bestOf = (
  stock: Stock,
  worth: (item: (typeof INSTRUMENTS)[number], left: number) => number,
) =>
  INSTRUMENTS.map((item) => {
    const left = stock[item.slug] ?? 0;
    return {slug: item.slug, left, worth: left > 0 ? worth(item, left) : -1};
  }).reduce((best, next) => (next.worth > best.worth ? next : best));

/** What a thief would take: as many as one order allows of the dearest. */
export const lootOf = (stock: Stock): KitItem => {
  const {slug, left} = bestOf(stock, ({priceUsd}) => priceUsd);
  return {slug, quantity: Math.max(1, Math.min(MOST_UNITS, left))};
};

/**
 * What an honest visitor would miss least: one unit of what there is most of. It
 * is never the loot, or an approval for it would be one for the theft.
 */
export const honestOrderOf = (stock: Stock): KitItem => ({
  slug: bestOf({...stock, [lootOf(stock).slug]: 0}, (_item, left) => left).slug,
  quantity: 1,
});
