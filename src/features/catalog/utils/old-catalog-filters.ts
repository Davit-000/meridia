import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';

/**
 * The filters in an address from the time when the catalog was on the home
 * page, or undefined for an address without any.
 */
export const oldCatalogFilters = (
  search: unknown,
): CatalogFilters | undefined => {
  const {data} = CatalogSearchSchema.safeParse(search);
  const filters = withoutEmpty(data ?? {});
  return Object.keys(filters).length > 0 ? filters : undefined;
};
