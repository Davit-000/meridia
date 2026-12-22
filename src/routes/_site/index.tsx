import type {MarkState} from '#/features/catalog/views/field-chart';

import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
import {MARKS} from '#/features/catalog/data/chart-marks';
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
import {FieldChart} from '#/features/catalog/views/field-chart';
import {TripPlanner} from '#/features/planner/views/trip-planner';
import {TourButton} from '#/features/tour/views/tour-button';

export const Route = createFileRoute('/_site/')({
  validateSearch: CatalogSearchSchema,
  loader: ({context}) =>
    context.queryClient.query({...stockQuery, staleTime: 'static'}),
  component: HomePage,
});

function HomePage() {
  const filters = withoutEmpty(Route.useSearch());
  const {data: stock} = useStockSuspenseQuery();
  const found = searchCatalog(filters, stock);
  const matching = new Set(found.map(({slug}) => slug));
  const filteredOut = new Map<string, MarkState>(
    MARKS.flatMap(({slug}) => (matching.has(slug) ? [] : [[slug, 'faded']])),
  );

  return (
    <>
      <TripPlanner
        header={
          <PageHeader
            title="Describe a trip. Watch the AI pack for it."
            description="This demo shop holds no AI key. The AI answers from your browser, and the shop checks each pick for stock, price and weight."
            action={<TourButton />}
          />
        }
        chart={<FieldChart states={filteredOut} />}
      />

      <PageSection
        id="catalog"
        title="Catalog"
        aside={
          <Text role="status" variant="muted">
            {found.length} {found.length === 1 ? 'instrument' : 'instruments'}
          </Text>
        }
      >
        <FinderForm key={filters.query} query={filters.query} />
        <ActiveFilters filters={filters} />
        <CatalogList instruments={found} stock={stock} />
      </PageSection>
    </>
  );
}
