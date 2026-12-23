import {useMutation} from '@tanstack/react-query';
import {toast} from 'sonner';

import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop, problemOf} from '#/features/shop-tools/utils/call-shop';

/**
 * Cancels, and says how it went. Pages read their data again on their own: see
 * `useShopRefresh`.
 */
export const useCancelReservationMutation = () =>
  useMutation({
    mutationFn: (id: string) => callShop(TOOL.cancelReservation, {id}),
    onSuccess: (_result, id) => toast.success(`Reservation ${id} is cancelled`),
    onError: (error) => toast.error(problemOf(error)),
  });
