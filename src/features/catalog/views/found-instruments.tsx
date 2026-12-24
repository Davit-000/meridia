import type {FC, ReactNode} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {Suspense} from 'react';

import {useStockQuery} from '#/features/catalog/queries/use-stock-query';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';

type FoundInstrumentsProps = Readonly<{
  filters: CatalogFilters;
  /** While it depends on the stock, and the shop has yet to tell. */
  fallback: ReactNode;
  children: (found: ReadonlyArray<Instrument>) => ReactNode;
}>;

const InStock: FC<Omit<FoundInstrumentsProps, 'fallback'>> = ({
  filters,
  children,
}) => {
  const {data: stock} = useStockQuery();
  // Without the stock, everything is shown and nothing claimed about it.
  return children(
    stock
      ? searchCatalog(filters, stock)
      : searchCatalog({...filters, inStock: undefined}, {}),
  );
};

/**
 * What the filters leave of the catalog. The catalog is a part of the site, so
 * only the filter for what is in stock has to wait for the shop.
 */
export const FoundInstruments: FC<FoundInstrumentsProps> = ({
  filters,
  fallback,
  children,
}) =>
  filters.inStock ? (
    <Suspense fallback={fallback}>
      <InStock filters={filters}>{children}</InStock>
    </Suspense>
  ) : (
    children(searchCatalog(filters, {}))
  );
