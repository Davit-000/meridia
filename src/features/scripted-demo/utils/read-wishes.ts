import type {Environment} from '#/features/catalog/data/instruments';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {CATEGORIES} from '#/features/catalog/data/instruments';
import {wordsOf} from '#/utils/rank';

const PLACES: Record<string, Environment> = {
  alpine: 'alpine',
  mountain: 'alpine',
  ridge: 'alpine',
  summit: 'alpine',
  snow: 'alpine',
  glacier: 'alpine',
  forest: 'forest',
  wood: 'forest',
  canopy: 'forest',
  tree: 'forest',
  coast: 'coast',
  coastal: 'coast',
  beach: 'coast',
  tide: 'coast',
  harbour: 'coast',
  harbor: 'coast',
  sea: 'coast',
  river: 'freshwater',
  stream: 'freshwater',
  lake: 'freshwater',
  freshwater: 'freshwater',
  field: 'field',
  farm: 'field',
  quarry: 'field',
  meadow: 'field',
};

/** Words that a question has around what it asks for. */
export const COMMON = new Set(
  (
    'under below less than max budget around about usd dollar gram hour day two three weekend trip carry going go take taking ' +
    'reserve book hold cancel compare versus vs open find recommend which measure measuring reading read light lightweight ' +
    'battery batteries charging need nothing without no free stock please want would like buy help survey one us we our each above'
  ).split(' '),
);

/** The filters that a description asks for, by its words alone. */
export const filtersIn = (text: string): CatalogFilters => {
  const words = wordsOf(text);
  const place = words.map((word) => PLACES[word]).find(Boolean);
  const category = CATEGORIES.find(
    (name) => words.includes(name) && name !== 'survey',
  );
  const price =
    /(?:under|below|less than|up to|max(?:imum)?|budget(?: of)?)\s*(?:us)?\$?\s*(\d{2,5})\b(?!\s*(?:g\b|gram|kg|hour|day))/i.exec(
      text,
    ) ?? /\$\s*(\d{2,5})/.exec(text);
  const grams = /(\d{2,5})\s*(?:g|grams?)\b/i.exec(text);
  const query = words
    .filter(
      (word) =>
        (word === 'tide' || !PLACES[word]) &&
        !COMMON.has(word) &&
        !/^\d/.test(word) &&
        word !== category &&
        word !== 'g',
    )
    .slice(0, 4)
    .join(' ');
  return {
    ...(query && {query}),
    ...(category && {category}),
    ...(place && {environment: place}),
    ...(price && {maxPriceUsd: Number(price[1])}),
    ...(grams && {maxWeightGrams: Number(grams[1])}),
    ...(/(?:no|without a?|nothing that needs)\s*(?:batter|charg)|battery.free/i.test(
      text,
    ) && {batteryFree: true}),
    ...(/in stock|available now/i.test(text) && {inStock: true}),
  };
};
