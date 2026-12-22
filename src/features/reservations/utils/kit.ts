import {instrumentBySlug} from '#/features/catalog/data/instruments';

export type KitItem = Readonly<{slug: string; quantity: number}>;

export const kitLines = (items: ReadonlyArray<KitItem>) =>
  items.flatMap(({slug, quantity}) => {
    const instrument = instrumentBySlug(slug);
    return instrument ? [{instrument, quantity}] : [];
  });

/** Always worked out here, never taken from a model's answer. */
export const kitTotals = (items: ReadonlyArray<KitItem>) =>
  kitLines(items).reduce(
    (sum, {instrument, quantity}) => ({
      priceUsd: sum.priceUsd + instrument.priceUsd * quantity,
      weightGrams: sum.weightGrams + instrument.weightGrams * quantity,
    }),
    {priceUsd: 0, weightGrams: 0},
  );
