import {useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {Section} from '#/components/common/page-section';
import {ActiveFilters} from '#/features/catalog/views/active-filters';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {CatalogList} from '#/features/catalog/views/catalog-list';
import {FieldChart} from '#/features/catalog/views/field-chart';
import {Finder} from '#/features/catalog/forms/finder-form/finder-form';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';
import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {useAssistant} from '#/features/assistant/assistant-provider';
import {cn} from '#/utils/cn';

export const Route = createFileRoute('/_site/')({
  validateSearch: CatalogSearchSchema,
  loader: ({context}) => context.queryClient.ensureQueryData(stockQuery),
  component: CatalogPage,
});

function CatalogPage() {
  const filters = withoutEmpty(Route.useSearch());
  const {data: stock} = useSuspenseQuery(stockQuery);
  const {open} = useAssistant();
  const found = searchCatalog(filters, stock);

  return (
    <>
      <div
        className={cn(
          'grid items-center gap-10',
          !open && 'lg:grid-cols-[5fr_7fr]',
        )}
      >
        <div className="flex flex-col gap-7">
          <PageHeader title="What do you need to measure?">
            Fourteen instruments for ridges, rivers and coasts. Your own AI
            account finds the right one, and the shop never sees your key.
          </PageHeader>
          <Finder key={filters.query} query={filters.query} />
        </div>
        <FieldChart matching={new Set(found.map(({slug}) => slug))} />
      </div>

      <Section
        id="catalog"
        title="Catalog"
        aside={
          <p role="status" className="text-muted-foreground">
            {found.length} {found.length === 1 ? 'instrument' : 'instruments'}
          </p>
        }
      >
        <div>
          <ActiveFilters filters={filters} />
          {found.length > 0 ? (
            <CatalogList instruments={found} stock={stock} />
          ) : (
            <p className="text-muted-foreground">
              Nothing matches all of these. Remove a filter to widen the search.
            </p>
          )}
        </div>
      </Section>
    </>
  );
}
