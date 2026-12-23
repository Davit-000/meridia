import type {Stock} from '#/features/catalog/utils/search-catalog';

import {queryOptions, useSuspenseQuery} from '@tanstack/react-query';

import {getStock} from '#/features/catalog/server/stock.functions';

/**
 * What the visitor can still reserve, or null while the shop cannot tell. The
 * catalog itself is part of the site, so its pages open without the database.
 */
export const stockQuery = queryOptions({
  queryKey: ['stock'],
  queryFn: async (): Promise<Stock | null> => {
    try {
      return await getStock();
    } catch (error) {
      console.warn('The stock is unknown:', error);
      return null;
    }
  },
});

export const useStockSuspenseQuery = () => useSuspenseQuery(stockQuery);
