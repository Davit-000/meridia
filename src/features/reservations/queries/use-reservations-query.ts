import {queryOptions} from '@tanstack/react-query';

import {getReservations} from '#/features/reservations/server/reservations.functions';
import {useServerReading} from '#/integrations/server-reading';

export type Reservation = Awaited<ReturnType<typeof getReservations>>[number];

/** The key of what cancels a reservation, whose id it is given. */
export const CANCEL_RESERVATION = ['cancel-reservation'];

/**
 * The visitor's reservations. The shop still calls one active while it is being
 * cancelled, and the page has shown it as cancelled by then. So it stays that
 * way, whatever the reason to read the list again.
 */
export const reservationsQuery = queryOptions({
  queryKey: ['reservations'],
  queryFn: async ({client}): Promise<Array<Reservation>> => {
    const reservations = await getReservations();
    const leaving = client
      .getMutationCache()
      .findAll({mutationKey: CANCEL_RESERVATION, status: 'pending'})
      .map(({state}) => state.variables);
    return reservations.map((one) =>
      leaving.includes(one.id) ? {...one, status: 'cancelled'} : one,
    );
  },
});

/** Has no data while the shop cannot tell. */
export const useReservationsQuery = () => useServerReading(reservationsQuery);
