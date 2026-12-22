import {useMutation} from '@tanstack/react-query';

import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop} from '#/features/shop-tools/utils/call-shop';

/** Pages read their data again on their own: see `useShopRefresh`. */
export const useCancelReservationMutation = () =>
  useMutation({
    mutationFn: (id: string) => callShop(TOOL.cancelReservation, {id}),
  });
