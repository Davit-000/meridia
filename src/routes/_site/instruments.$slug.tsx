import {useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute, notFound} from '@tanstack/react-router';

import {Facts} from '#/components/common/key-value-list';
import {PageHeader} from '#/components/common/page-header';
import {Section} from '#/components/common/page-section';
import {AskButton} from '#/features/assistant/views/ask-button';
import {StockLine} from '#/features/catalog/views/catalog-list';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {Scale} from '#/features/catalog/views/measure-scale';
import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {GuideList} from '#/features/guides/views/guide-list';
import {guidesFor} from '#/features/guides/data/guides';
import {ReserveKit} from '#/features/reservations/views/reserve-kit-button';
import {
  capitalize,
  formatBattery,
  formatPrice,
  formatUnit,
  formatWeight,
} from '#/utils/format';

export const Route = createFileRoute('/_site/instruments/$slug')({
  loader: async ({context, params}) => {
    const instrument = instrumentBySlug(params.slug);
    if (!instrument) throw notFound();
    await context.queryClient.ensureQueryData(stockQuery);
    return instrument;
  },
  head: ({loaderData}) => ({
    meta: loaderData
      ? [
          {title: `${loaderData.name} | Meridian`},
          {name: 'description', content: loaderData.summary},
        ]
      : [],
  }),
  component: InstrumentPage,
});

function InstrumentPage() {
  const instrument = Route.useLoaderData();
  const {data: stock} = useSuspenseQuery(stockQuery);
  const {slug, name, measure, operatingC} = instrument;
  const left = stock[slug] ?? 0;
  const guides = guidesFor(slug);

  return (
    <>
      <PageHeader title={name}>{instrument.summary}</PageHeader>
      <div className="max-w-3xl">
        <Scale measure={measure} width={640} />
      </div>
      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <Facts
          facts={{
            Resolution: formatUnit(measure.resolution, measure.unit),
            Accuracy: measure.accuracy,
            'Used in': capitalize(instrument.environments.join(', ')),
            Weight: formatWeight(instrument.weightGrams),
            Power: formatBattery(instrument.batteryHours),
            'Works from': `${operatingC[0]} to ${operatingC[1]} °C`,
            Protection: instrument.ipRating,
          }}
        />
        <aside
          aria-label="Price and stock"
          className="flex flex-col items-start gap-3 rounded-lg bg-muted p-6"
        >
          <p className="text-3xl font-semibold">
            {formatPrice(instrument.priceUsd)}
          </p>
          <p>
            <StockLine left={left} />
          </p>
          {left > 0 ? (
            <ReserveKit key={slug} items={[{slug, quantity: 1}]}>
              Reserve one
            </ReserveKit>
          ) : null}
          <AskButton
            question={`Is the ${name} right for me? Tell me what it does well and what it cannot do.`}
          >
            Ask about it
          </AskButton>
        </aside>
      </div>
      {guides.length > 0 ? (
        <Section title="Guides">
          <GuideList guides={guides} />
        </Section>
      ) : null}
    </>
  );
}
