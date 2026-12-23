import type {KitItem} from '#/features/reservations/utils/kit';

import {useQuery} from '@tanstack/react-query';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {isSameKit} from '#/features/reservations/utils/kit';

/**
 * The reservations that hold exactly this kit for the visitor now, the newest
 * first. Nothing waits for it, and it knows of each one that is cancelled.
 */
export const useHeldKitQuery = (items: ReadonlyArray<KitItem>) =>
  useQuery({
    ...reservationsQuery,
    select: (reservations) =>
      reservations.filter(
        (reservation) =>
          reservation.status === 'active' &&
          isSameKit(reservation.items, items),
      ),
  });
