import type {FC} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';

import {Fragment} from 'react';
import {SearchXIcon} from 'lucide-react';

import {SkeletonOf} from '#/components/common/skeleton-of';
import {ButtonLink} from '#/components/router/button-link';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {ItemGroup, ItemSeparator} from '#/components/ui/item';
import {CatalogItem} from '#/features/catalog/views/catalog-item';

type CatalogListProps = Readonly<{
  instruments: ReadonlyArray<Instrument>;
}>;

export const CatalogList: FC<CatalogListProps> = ({instruments}) =>
  instruments.length > 0 ? (
    <ItemGroup>
      {instruments.map((instrument) => (
        <Fragment key={instrument.slug}>
          <ItemSeparator />
          <CatalogItem instrument={instrument} />
        </Fragment>
      ))}
    </ItemGroup>
  ) : (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>Nothing matches all of these</EmptyTitle>
        <EmptyDescription>
          Remove a filter to widen the search.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink to="/catalog" variant="outline" resetScroll={false}>
          Clear all filters
        </ButtonLink>
      </EmptyContent>
    </Empty>
  );

/** The same list before it is known which of them it will show. */
export const CatalogListWaiting: FC<CatalogListProps> = ({instruments}) => (
  <div role="status" aria-label="Reading the stock">
    {instruments.map((instrument) => (
      <Fragment key={instrument.slug}>
        <ItemSeparator />
        <div className="py-5">
          <SkeletonOf className="w-full">
            <CatalogItem instrument={instrument} />
          </SkeletonOf>
        </div>
      </Fragment>
    ))}
  </div>
);
