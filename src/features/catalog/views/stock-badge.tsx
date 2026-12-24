import type {FC} from 'react';

import {Suspense} from 'react';

import {SkeletonOf} from '#/components/common/skeleton-of';
import {Badge} from '#/components/ui/badge';
import {useStockQuery} from '#/features/catalog/queries/use-stock-query';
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

type LiveStockBadgeProps = Readonly<{slug: string}>;

const KnownStock: FC<LiveStockBadgeProps> = ({slug}) => {
  const {data: stock} = useStockQuery();
  return <StockBadge slug={slug} left={stock?.[slug]} />;
};

/** The same, from the stock as the shop has it now. */
export const LiveStockBadge: FC<LiveStockBadgeProps> = ({slug}) => (
  <Suspense
    fallback={
      <SkeletonOf className="rounded-full">
        <Badge>10 in stock</Badge>
      </SkeletonOf>
    }
  >
    <KnownStock slug={slug} />
  </Suspense>
);
