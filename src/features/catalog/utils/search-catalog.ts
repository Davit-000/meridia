import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {rank} from '#/utils/rank';

/** Units free to reserve, by slug. A slug that is missing has none. */
export type Stock = Readonly<Record<string, number>>;

/** What someone who has reserved nothing can reserve. */
export const FULL_STOCK: Stock = Object.fromEntries(
  INSTRUMENTS.map(({slug, units}) => [slug, units]),
);

/** What is left once the server has said that these are reserved. */
export const stockWithout = (
  stock: Stock,
  items: ReadonlyArray<Readonly<{slug: string; quantity: number}>>,
): Stock => ({
  ...stock,
  ...Object.fromEntries(
    items.map(({slug, quantity}) => [
      slug,
      Math.max(0, (stock[slug] ?? 0) - quantity),
    ]),
  ),
});

export const searchCatalog = (filters: CatalogFilters, stock: Stock) => {
  const {query, category, environment, batteryFree, inStock} = filters;
  const {maxPriceUsd = Infinity, maxWeightGrams = Infinity} = filters;

  const allowed = INSTRUMENTS.filter(
    (item) =>
      (!category || item.category === category) &&
      (!environment || item.environments.includes(environment)) &&
      item.priceUsd <= maxPriceUsd &&
      item.weightGrams <= maxWeightGrams &&
      (!batteryFree || item.batteryHours === 0) &&
      (!inStock || (stock[item.slug] ?? 0) > 0),
  );
  return rank(allowed, query ?? '', (item) => [
    {text: item.name, weight: 4},
    {text: item.measure.quantity, weight: 3},
    {text: item.searchWords, weight: 3},
    {text: `${item.category} ${item.environments.join(' ')}`, weight: 2},
    {text: item.summary, weight: 1},
  ]);
};
