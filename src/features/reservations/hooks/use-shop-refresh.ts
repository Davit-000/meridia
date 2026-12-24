import type {QueryClient} from '@tanstack/react-query';

import {useEffect} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {stockQuery} from '#/features/catalog/queries/use-stock-query';
import {CANCEL_RESERVATION} from '#/features/reservations/mutations/use-cancel-reservation-mutation';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {onShopWrite} from '#/features/shop-tools/utils/shop-tools';

/** Reads the stock and the reservations again. */
export const refreshShop = (queryClient: QueryClient) => {
  for (const {queryKey} of [stockQuery, reservationsQuery]) {
    void queryClient.invalidateQueries({queryKey});
  }
};

/**
 * Reads the stock and the reservations again after each write. A model can
 * reserve from any page, so this does not hang on one button's mutation.
 */
export const useShopRefresh = () => {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      onShopWrite(() => {
        // While another one is being cancelled, the shop still calls it active.
        // The last of them reads.
        const cancelling = queryClient.isMutating({
          mutationKey: CANCEL_RESERVATION,
        });
        if (cancelling < 2) refreshShop(queryClient);
      }),
    [queryClient],
  );
};
