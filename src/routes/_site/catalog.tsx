import {createFileRoute} from '@tanstack/react-router';
import {BookOpenIcon} from 'lucide-react';

import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {FinderForm} from '#/features/catalog/forms/finder-form/finder-form';
import {
  stockQuery,
  useStockSuspenseQuery,
} from '#/features/catalog/queries/use-stock-suspense-query';
import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';
import {ActiveFilters} from '#/features/catalog/views/active-filters';
import {CatalogList} from '#/features/catalog/views/catalog-list';
import {StockNotice} from '#/features/catalog/views/stock-notice';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/catalog')({
  validateSearch: CatalogSearchSchema,
  loader: ({context}) =>
    context.queryClient.query({...stockQuery, staleTime: 'static'}),
  head: () => ({
    meta: pageMeta({
      title: 'Shop',
      description:
        'Every instrument of the shop, with its range, its price and what is in stock. Search by words, or describe the job to your AI.',
    }),
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const filters = withoutEmpty(Route.useSearch());
  const {data: stock} = useStockSuspenseQuery();
  // Without the stock, everything is shown and nothing claimed about it.
  const found = searchCatalog(
    stock ? filters : {...filters, inStock: undefined},
    stock ?? {},
  );

  return (
    <>
      <PageHeader
        title="Shop"
        description="Instruments for ridges, rivers and coasts. Nothing is charged: a reservation holds them for 48 hours. This is a demonstration, so each visitor has the whole stock to themselves."
        action={
          <TextLink to="/guides" className="self-start has-[>svg]:px-0">
            <BookOpenIcon data-icon="inline-start" />
            Not sure what you need? Read the guides
          </TextLink>
        }
      />
      <PageSection
        title="Catalog"
        aside={
          <Text role="status" variant="muted">
            {found.length} {found.length === 1 ? 'instrument' : 'instruments'}
          </Text>
        }
      >
        <FinderForm key={filters.query} query={filters.query} />
        <ActiveFilters filters={filters} />
        {stock ? null : <StockNotice />}
        <CatalogList instruments={found} stock={stock} />
      </PageSection>
    </>
  );
}
