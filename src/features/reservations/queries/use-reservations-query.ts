import {queryOptions} from '@tanstack/react-query';

import {getReservations} from '#/features/reservations/server/reservations.functions';
import {useServerReading} from '#/integrations/server-reading';

export const reservationsQuery = queryOptions({
  queryKey: ['reservations'],
  queryFn: () => getReservations(),
});

export type Reservation = Awaited<ReturnType<typeof getReservations>>[number];

/** Has no data while the shop cannot tell. */
export const useReservationsQuery = () => useServerReading(reservationsQuery);
