import {createServerFn} from '@tanstack/react-start';

import {readStock} from '#/features/catalog/server/stock.server';
import {visitorIdOf} from '#/features/visitor/server/visitor.server';

export const getStock = createServerFn({method: 'GET'}).handler(() =>
  readStock(visitorIdOf()),
);
