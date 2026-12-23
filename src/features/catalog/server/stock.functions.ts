import {createServerFn} from '@tanstack/react-start';

import {readStock} from '#/features/catalog/server/stock.server';
import {anyReader} from '#/features/visitor/server/visitor-only';

export const getStock = createServerFn({method: 'GET'})
  .middleware([anyReader])
  .handler(({context}) => readStock(context.visitorId));
