import type {Reservation} from '#/features/reservations/queries/use-reservations-query';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop, problemOf} from '#/features/shop-tools/utils/call-shop';

export const CANCEL_RESERVATION = ['cancel-reservation'];

/**
 * Shows the reservation as cancelled at once, and takes that back when the shop
 * refuses. It only gives something up, so nobody relies on it too early. The
 * units come back with the next reading of the stock, and that waits for the
 * shop: see `useShopRefresh`.
 */
export const useCancelReservationMutation = () => {
  const queryClient = useQueryClient();
  const {queryKey} = reservationsQuery;
  /** Only this one, since another can be cancelled at the same time. */
  const show = (id: string, status: Reservation['status']) =>
    queryClient.setQueryData(queryKey, (known) =>
      known?.map((one) => (one.id === id ? {...one, status} : one)),
    );

  return useMutation({
    mutationKey: CANCEL_RESERVATION,
    mutationFn: (id: string) => callShop(TOOL.cancelReservation, {id}),
    onMutate: async (id) => {
      // A list from before would bring it back.
      await queryClient.cancelQueries({queryKey});
      show(id, 'cancelled');
    },
    onSuccess: (_result, id) => toast.success(`Reservation ${id} is cancelled`),
    onError: (error, id) => {
      show(id, 'active');
      toast.error(problemOf(error));
    },
  });
};
