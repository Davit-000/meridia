import {queryOptions, useSuspenseQuery} from '@tanstack/react-query';

import {getStock} from '#/features/catalog/server/get-stock';

export const stockQuery = queryOptions({
  queryKey: ['stock'],
  queryFn: () => getStock(),
});

export const useStockSuspenseQuery = () => useSuspenseQuery(stockQuery);
