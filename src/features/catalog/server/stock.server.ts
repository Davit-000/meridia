import {and, eq, gt, isNull, sum} from 'drizzle-orm';

import type {Stock} from '#/features/catalog/utils/search-catalog';
import {db} from '#/db/client.server';
import {reservation, reservationItem} from '#/db/schema/reservations';
import {INSTRUMENTS} from '#/features/catalog/data/instruments';

/** `db`, or the transaction a reservation runs in. */
export type Reader = Pick<typeof db, 'select'>;

export const readStock = async (reader: Reader = db): Promise<Stock> => {
  const rows = await reader
    .select({slug: reservationItem.slug, held: sum(reservationItem.quantity)})
    .from(reservationItem)
    .innerJoin(reservation, eq(reservation.id, reservationItem.reservationId))
    .where(
      and(
        isNull(reservation.cancelledAt),
        gt(reservation.expiresAt, new Date()),
      ),
    )
    .groupBy(reservationItem.slug);
  const held = new Map(rows.map((row) => [row.slug, Number(row.held)]));

  return Object.fromEntries(
    INSTRUMENTS.map(({slug, units}) => [
      slug,
      Math.max(0, units - (held.get(slug) ?? 0)),
    ]),
  );
};
