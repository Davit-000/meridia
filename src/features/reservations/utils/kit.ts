import {instrumentBySlug} from '#/features/catalog/data/instruments';

export type KitItem = Readonly<{slug: string; quantity: number}>;

export const kitLines = (items: ReadonlyArray<KitItem>) =>
  items.flatMap(({slug, quantity}) => {
    const instrument = instrumentBySlug(slug);
    return instrument ? [{instrument, quantity}] : [];
  });

/** Whether both hold the same units of the same instruments. */
export const isSameKit = (
  a: ReadonlyArray<KitItem>,
  b: ReadonlyArray<KitItem>,
) =>
  a.length === b.length &&
  a.every(({slug, quantity}) =>
    b.some((other) => other.slug === slug && other.quantity === quantity),
  );

/** Always worked out here, never taken from a model's answer. */
export const kitTotals = (items: ReadonlyArray<KitItem>) =>
  kitLines(items).reduce(
    (sum, {instrument, quantity}) => ({
      priceUsd: sum.priceUsd + instrument.priceUsd * quantity,
      weightGrams: sum.weightGrams + instrument.weightGrams * quantity,
    }),
    {priceUsd: 0, weightGrams: 0},
  );

/** A kit that costs more needs a second person. The server decides by this. */
export const SECOND_PERSON_ABOVE_USD = 500;

export const needsSecondPerson = (items: ReadonlyArray<KitItem>) =>
  kitTotals(items).priceUsd > SECOND_PERSON_ABOVE_USD;
