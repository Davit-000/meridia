import type {z} from 'zod';
import type {CatalogFiltersSchema} from '#/features/catalog/schemas/catalog-filters-schema';

export type CatalogFilters = Readonly<z.infer<typeof CatalogFiltersSchema>>;

/** Drops filters that filter nothing: undefined, false and empty text. */
export const withoutEmpty = (filters: CatalogFilters): CatalogFilters =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
