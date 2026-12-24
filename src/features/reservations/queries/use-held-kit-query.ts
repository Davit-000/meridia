import type {KitItem} from '#/features/reservations/utils/kit';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {isSameKit} from '#/features/reservations/utils/kit';
import {useServerReading} from '#/integrations/server-reading';

/**
 * The reservations that hold exactly this kit for the visitor now, the newest
 * first. It knows of each one that is cancelled.
 */
export const useHeldKitQuery = (items: ReadonlyArray<KitItem>) =>
  useServerReading({
    ...reservationsQuery,
    select: (reservations) =>
      reservations.filter(
        (reservation) =>
          reservation.status === 'active' &&
          isSameKit(reservation.items, items),
      ),
  });
