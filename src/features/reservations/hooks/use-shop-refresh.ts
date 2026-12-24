import {useEffect} from 'react';

import {useReadShopAgain} from '#/features/reservations/hooks/use-read-shop-again';
import {onShopWrite} from '#/features/shop-tools/utils/shop-tools';

/**
 * Reads the stock and the reservations again after each write. A model can
 * reserve from any page, so this does not hang on one button's mutation.
 */
export const useShopRefresh = () => {
  const readShopAgain = useReadShopAgain();

  useEffect(() => onShopWrite(readShopAgain), [readShopAgain]);
};
