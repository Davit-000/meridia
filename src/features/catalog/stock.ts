import {queryOptions} from '@tanstack/react-query';
import {createServerFn} from '@tanstack/react-start';

import {readStock} from '#/features/catalog/stock.server';

const getStock = createServerFn({method: 'GET'}).handler(() => readStock());

export const stockQuery = queryOptions({
  queryKey: ['stock'],
  queryFn: () => getStock(),
});
