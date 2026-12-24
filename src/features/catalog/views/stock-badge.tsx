import type {FC} from 'react';

import {Badge} from '#/components/ui/badge';
import {stockWords} from '#/features/catalog/utils/stock-words';

type StockBadgeProps = Readonly<{
  slug: string;
  /** What this visitor can still reserve. Missing while nobody knows. */
  left?: number;
}>;

export const StockBadge: FC<StockBadgeProps> = ({slug, left}) => (
  <Badge variant={left ? 'secondary' : 'outline'}>
    {left === undefined ? 'Stock unknown' : stockWords(slug, left)}
  </Badge>
);
