import {useCallback} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {stockQuery} from '#/features/catalog/queries/use-stock-query';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';

/** A function that reads the stock and the reservations again. */
export const useReadShopAgain = () => {
  const queryClient = useQueryClient();

  // The effects that call it must not run again with each render.
  return useCallback(() => {
    for (const {queryKey} of [stockQuery, reservationsQuery]) {
      void queryClient.invalidateQueries({queryKey});
    }
  }, [queryClient]);
};
