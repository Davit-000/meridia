import type {Category, Environment} from '#/features/catalog/data/instruments';

/** Kept apart from its Zod schema, so the page can use it without loading Zod. */
export type CatalogFilters = Readonly<{
  query?: string;
  category?: Category;
  environment?: Environment;
  maxPriceUsd?: number;
  maxWeightGrams?: number;
  batteryFree?: boolean;
  inStock?: boolean;
}>;

/** Drops filters that filter nothing: undefined, false and empty text. */
export const withoutEmpty = (filters: CatalogFilters): CatalogFilters =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
