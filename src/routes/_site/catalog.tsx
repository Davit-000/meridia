import {createFileRoute} from '@tanstack/react-router';
import {BookOpenIcon} from 'lucide-react';

import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {FinderForm} from '#/features/catalog/forms/finder-form/finder-form';
import {stockQuery} from '#/features/catalog/queries/use-stock-query';
import {CatalogSearchSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';
import {ActiveFilters} from '#/features/catalog/views/active-filters';
import {
  CatalogList,
  CatalogListWaiting,
} from '#/features/catalog/views/catalog-list';
import {FoundInstruments} from '#/features/catalog/views/found-instruments';
import {StockCheck} from '#/features/catalog/views/stock-check';
import {startReading} from '#/integrations/server-reading';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/catalog')({
  validateSearch: CatalogSearchSchema,
  loader: ({context}) => startReading(context.queryClient, stockQuery),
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
          <div className="flex flex-wrap items-baseline justify-end gap-x-4">
            <StockCheck />
            <Text asChild variant="muted">
              <div role="status">
                <FoundInstruments
                  filters={filters}
                  fallback={<SkeletonOf>10 instruments</SkeletonOf>}
                >
                  {({length}) =>
                    `${length} ${length === 1 ? 'instrument' : 'instruments'}`
                  }
                </FoundInstruments>
              </div>
            </Text>
          </div>
        }
      >
        <FinderForm query={filters.query} />
        <ActiveFilters filters={filters} />
        <FoundInstruments
          filters={filters}
          fallback={
            <CatalogListWaiting
              instruments={searchCatalog({...filters, inStock: undefined}, {})}
            />
          }
        >
          {(found) => <CatalogList instruments={found} />}
        </FoundInstruments>
      </PageSection>
    </>
  );
}
