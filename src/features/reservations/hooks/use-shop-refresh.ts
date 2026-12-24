import {useEffect} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {useReadShopAgain} from '#/features/reservations/hooks/use-read-shop-again';
import {CANCEL_RESERVATION} from '#/features/reservations/mutations/use-cancel-reservation-mutation';
import {onShopWrite} from '#/features/shop-tools/utils/shop-tools';

/**
 * Reads the stock and the reservations again after each write. A model can
 * reserve from any page, so this does not hang on one button's mutation.
 */
export const useShopRefresh = () => {
  const queryClient = useQueryClient();
  const readShopAgain = useReadShopAgain();

  useEffect(
    () =>
      onShopWrite(() => {
        // While another one is being cancelled, the shop still calls it active.
        // The last of them reads.
        const cancelling = queryClient.isMutating({
          mutationKey: CANCEL_RESERVATION,
        });
        if (cancelling < 2) readShopAgain();
      }),
    [queryClient, readShopAgain],
  );
};
