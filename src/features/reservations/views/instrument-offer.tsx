import type {FC} from 'react';

import {Suspense} from 'react';

import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {useStockQuery} from '#/features/catalog/queries/use-stock-query';
import {holdsAll} from '#/features/catalog/utils/stock-words';
import {StockNotice} from '#/features/catalog/views/stock-notice';
import {
  ReserveKitButton,
  ReserveKitWaiting,
} from '#/features/reservations/views/reserve-kit-button';

const LABEL = 'Reserve one';

type InstrumentOfferProps = Readonly<{slug: string}>;

const Offer: FC<InstrumentOfferProps> = ({slug}) => {
  const {data: stock, refetch} = useStockQuery();
  const left = stock?.[slug] ?? 0;

  return (
    <>
      <ReserveKitButton
        // Another instrument's page starts afresh.
        key={slug}
        items={[{slug, quantity: 1}]}
        label={LABEL}
        outOfStock={left < 1}
      />
      {stock ? null : <StockNotice onRetry={refetch} />}
      {stock && left < 1 ? (
        <Text variant="small">
          {holdsAll(slug, left) ? (
            <>
              Look at <TextLink to="/reservations">your reservations</TextLink>{' '}
              to cancel one.
            </>
          ) : (
            'None can be reserved now.'
          )}
        </Text>
      ) : null}
    </>
  );
};

/** What a visitor can do about one instrument: reserve it, or read why not. */
export const InstrumentOffer: FC<InstrumentOfferProps> = ({slug}) => (
  // As high as the usual offer, so that nothing below it moves for another one.
  <div className="min-h-24 @lg/page:min-h-19">
    <Suspense
      fallback={
        <ReserveKitWaiting items={[{slug, quantity: 1}]} label={LABEL} />
      }
    >
      <Offer slug={slug} />
    </Suspense>
  </div>
);
