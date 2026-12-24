import type {FC} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';
import type {Stock} from '#/features/catalog/utils/search-catalog';

import {Fragment} from 'react';
import {SearchXIcon} from 'lucide-react';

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
  /** Null while the shop cannot tell. */
  stock: Stock | null;
}>;

export const CatalogList: FC<CatalogListProps> = ({instruments, stock}) =>
  instruments.length > 0 ? (
    <ItemGroup>
      {instruments.map((instrument) => (
        <Fragment key={instrument.slug}>
          <ItemSeparator />
          <CatalogItem
            instrument={instrument}
            left={stock?.[instrument.slug]}
          />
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
