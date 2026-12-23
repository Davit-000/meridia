import type {Reservation} from '#/features/reservations/queries/use-reservations-suspense-query';

import {useQuery} from '@tanstack/react-query';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';

const countActive = (reservations: ReadonlyArray<Reservation>) =>
  reservations.filter(({status}) => status === 'active').length;

/**
 * How many reservations are held for the visitor now. No page waits for it, and
 * there is no number until it is known, or when it cannot be read.
 */
export const useReservationCountQuery = () =>
  useQuery({...reservationsQuery, select: countActive});
