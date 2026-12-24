import type {Reservation} from '#/features/reservations/queries/use-reservations-query';

import {useMutation} from '@tanstack/react-query';
import {toast} from 'sonner';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop, problemOf} from '#/features/shop-tools/utils/call-shop';

const {queryKey} = reservationsQuery;

export const CANCEL_RESERVATION = ['cancel-reservation'];

/** Changes only this one, since another can be cancelled at the same time. */
const withStatus =
  (id: string, status: Reservation['status']) =>
  (known: Array<Reservation> | undefined) =>
    known?.map((one) => (one.id === id ? {...one, status} : one));

/**
 * Shows the reservation as cancelled at once, and takes that back when the shop
 * refuses. It only gives something up, so nobody relies on it too early. The
 * units come back with the next reading of the stock, and that waits for the
 * shop: see `useShopRefresh`.
 */
export const useCancelReservationMutation = () =>
  useMutation({
    mutationKey: CANCEL_RESERVATION,
    mutationFn: (id: string) => callShop(TOOL.cancelReservation, {id}),
    onMutate: async (id, {client}) => {
      // A list from before would bring it back.
      await client.cancelQueries({queryKey});
      client.setQueryData(queryKey, withStatus(id, 'cancelled'));
    },
    onSuccess: (_result, id) => toast.success(`Reservation ${id} is cancelled`),
    onError: (error, id, _before, {client}) => {
      client.setQueryData(queryKey, withStatus(id, 'active'));
      toast.error(problemOf(error));
    },
  });
