import type {QueryClient} from '@tanstack/react-query';

import {useEffect} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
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

  useEffect(() => onShopWrite(() => refreshShop(queryClient)), [queryClient]);
};
