import type {FC} from 'react';

import {Badge} from '#/components/ui/badge';

type StockBadgeProps = Readonly<{left: number}>;

export const StockBadge: FC<StockBadgeProps> = ({left}) => (
  <Badge variant={left > 0 ? 'secondary' : 'outline'}>
    {left > 0 ? `${left} in stock` : 'Out of stock'}
  </Badge>
);
