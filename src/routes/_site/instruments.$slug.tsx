import {createFileRoute, notFound} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
import {PlainLink} from '#/components/router/plain-link';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card';
import {AskButton} from '#/features/assistant/views/ask-button';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {
  stockQuery,
  useStockSuspenseQuery,
} from '#/features/catalog/queries/use-stock-suspense-query';
import {InstrumentFacts} from '#/features/catalog/views/instrument-facts';
import {MeasureScale} from '#/features/catalog/views/measure-scale';
import {StockBadge} from '#/features/catalog/views/stock-badge';
import {StockNotice} from '#/features/catalog/views/stock-notice';
import {guidesFor} from '#/features/guides/data/guides';
import {GuideList} from '#/features/guides/views/guide-list';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {formatPrice} from '#/utils/format';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/instruments/$slug')({
  loader: async ({context, params}) => {
    const instrument = instrumentBySlug(params.slug);
    if (!instrument) throw notFound();
    await context.queryClient.query({...stockQuery, staleTime: 'static'});
    return instrument;
  },
  head: ({loaderData}) => ({
    meta: loaderData
      ? pageMeta({title: loaderData.name, description: loaderData.summary})
      : [],
  }),
  component: InstrumentPage,
});

function InstrumentPage() {
  const instrument = Route.useLoaderData();
  const {data: stock} = useStockSuspenseQuery();
  const {slug, name} = instrument;
  const left = stock?.[slug];
  const guides = guidesFor(slug);

  return (
    <>
      <PageHeader
        title={name}
        description={instrument.summary}
        parent={<PlainLink to="/catalog">Shop</PlainLink>}
      />
      <div className="max-w-3xl">
        <MeasureScale measure={instrument.measure} width={640} />
      </div>
      <div className="grid items-start gap-10 @3xl/page:grid-cols-[3fr_2fr]">
        <InstrumentFacts instrument={instrument} />
        <Card role="region" aria-label="Price and stock">
          <CardHeader>
            <CardTitle>
              <Text variant="price">{formatPrice(instrument.priceUsd)}</Text>
            </CardTitle>
            <CardAction>
              <StockBadge slug={slug} left={left} />
            </CardAction>
          </CardHeader>
          <CardContent className="empty:hidden">
            {/* Another instrument's page starts afresh. */}
            <ReserveKitButton
              key={slug}
              items={[{slug, quantity: 1}]}
              label="Reserve one"
              outOfStock={!left}
            />
            {stock ? null : <StockNotice />}
          </CardContent>
          <CardFooter>
            <AskButton
              question={`Is the ${name} right for me? Tell me what it does well and what it cannot do.`}
            >
              Ask about it
            </AskButton>
          </CardFooter>
        </Card>
      </div>
      {guides.length > 0 ? (
        <PageSection title="Guides">
          <GuideList guides={guides} />
        </PageSection>
      ) : null}
    </>
  );
}
