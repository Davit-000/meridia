import {queryOptions, useSuspenseQuery} from '@tanstack/react-query';

import {getReservations} from '#/features/reservations/server/get-reservations';

export const reservationsQuery = queryOptions({
  queryKey: ['reservations'],
  queryFn: () => getReservations(),
});

export type Reservation = Awaited<ReturnType<typeof getReservations>>[number];

export const useReservationsSuspenseQuery = () =>
  useSuspenseQuery(reservationsQuery);
