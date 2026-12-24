import type {FC} from 'react';

import {FailedReading} from '#/components/common/failed-reading';

type StockNoticeProps = Readonly<{onRetry: () => Promise<unknown>}>;

/** Says why nothing can be reserved while the stock is unknown. */
export const StockNotice: FC<StockNoticeProps> = ({onRetry}) => (
  <FailedReading onRetry={onRetry}>
    The shop cannot tell what is in stock, so nothing can be reserved now.
  </FailedReading>
);
