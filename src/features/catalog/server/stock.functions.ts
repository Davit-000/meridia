import {createServerFn} from '@tanstack/react-start';

import {readStock} from '#/features/catalog/server/stock.server';

export const getStock = createServerFn({method: 'GET'}).handler(() =>
  readStock(),
);
