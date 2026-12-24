import {queryOptions} from '@tanstack/react-query';

import {getStock} from '#/features/catalog/server/stock.functions';
import {useServerReading} from '#/integrations/server-reading';

/** What the visitor can still reserve. */
export const stockQuery = queryOptions({
  queryKey: ['stock'],
  queryFn: () => getStock(),
});

/** Has no data while the shop cannot tell. The catalog does not need it. */
export const useStockQuery = () => useServerReading(stockQuery);
