import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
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

export const Route = createFileRoute('/_site/')({
  validateSearch: CatalogSearchSchema,
  loader: ({context}) =>
    context.queryClient.query({...stockQuery, staleTime: 'static'}),
  component: CatalogPage,
});

function CatalogPage() {
  const filters = withoutEmpty(Route.useSearch());
  const {data: stock} = useStockSuspenseQuery();
  const found = searchCatalog(filters, stock);

  return (
    <>
      <div className="grid items-center gap-10 @5xl/page:grid-cols-[5fr_7fr]">
        <div className="flex flex-col gap-7">
          <PageHeader
            title="What do you need to measure?"
            description="Fourteen instruments for ridges, rivers and coasts. Your own AI account finds the right one, and the shop never sees your key."
          />
          <FinderForm key={filters.query} query={filters.query} />
        </div>
        <FieldChart matching={new Set(found.map(({slug}) => slug))} />
      </div>

      <PageSection
        id="catalog"
        title="Catalog"
        aside={
          <Text role="status" variant="muted">
            {found.length} {found.length === 1 ? 'instrument' : 'instruments'}
          </Text>
        }
      >
        <ActiveFilters filters={filters} />
        <CatalogList instruments={found} stock={stock} />
      </PageSection>
    </>
  );
}
