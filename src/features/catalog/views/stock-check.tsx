import type {FC} from 'react';

import {Suspense} from 'react';

import {LoadingButton} from '#/components/common/loading-button';
import {Text} from '#/components/common/text';
import {useStockQuery} from '#/features/catalog/queries/use-stock-query';
import {useRetry} from '#/hooks/use-retry';
import {hasFailed} from '#/integrations/query-client';
import {passFocusOn} from '#/utils/focus-heir';

const Check: FC = () => {
  const stock = useStockQuery();
  const {trying, retry} = useRetry(stock.refetch);
  if (!hasFailed(stock)) return null;

  return (
    <div ref={passFocusOn} className="flex items-baseline gap-3">
      {/* Each instrument says it too, and a phone has no room for both. */}
      <Text role="alert" variant="muted" className="@max-3xl/page:sr-only">
        The shop cannot tell what is in stock.
      </Text>
      <LoadingButton
        size="xs"
        variant="outline"
        loading={trying}
        loadingLabel="Checking"
        onClick={retry}
      >
        Check the stock
      </LoadingButton>
    </div>
  );
};

/**
 * For the line of a title: says that the stock is unknown and asks again. The
 * catalog below can be read without it, so it does not move out of the way.
 */
export const StockCheck: FC = () => (
  <Suspense>
    <Check />
  </Suspense>
);
