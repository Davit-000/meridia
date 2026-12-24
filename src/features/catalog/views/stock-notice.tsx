import type {FC} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';

/** Says why nothing can be reserved while the stock is unknown. */
export const StockNotice: FC = () => (
  <ErrorAlert>
    The shop cannot tell what is in stock at the moment, so nothing can be
    reserved. Try again in a minute.
  </ErrorAlert>
);
