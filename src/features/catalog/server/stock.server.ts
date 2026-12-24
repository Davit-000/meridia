import {and, eq, gt, isNull, sum} from 'drizzle-orm';

import type {Stock} from '#/features/catalog/utils/search-catalog';
import {db} from '#/db/client.server';
import {reservation, reservationItem} from '#/db/schema/reservations';
import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {FULL_STOCK} from '#/features/catalog/utils/search-catalog';

/** `db`, or the transaction a reservation runs in. */
type Reader = Pick<typeof db, 'select'>;

const heldBy = async (visitorId: string, reader: Reader) => {
  const rows = await reader
    .select({slug: reservationItem.slug, held: sum(reservationItem.quantity)})
    .from(reservationItem)
    .innerJoin(reservation, eq(reservation.id, reservationItem.reservationId))
    .where(
      and(
        eq(reservation.visitorId, visitorId),
        isNull(reservation.cancelledAt),
        gt(reservation.expiresAt, new Date()),
      ),
    )
    .groupBy(reservationItem.slug);
  return new Map(rows.map((row) => [row.slug, Number(row.held)]));
};

/**
 * What this visitor can still reserve. Each visitor has the whole stock to
 * themselves, so nobody can empty the shop for the others. Someone without the
 * cookie holds nothing, and the database is not asked.
 */
export const readStock = async (
  visitorId: string | null,
  reader: Reader = db,
): Promise<Stock> => {
  if (!visitorId) return FULL_STOCK;
  const held = await heldBy(visitorId, reader);

  return Object.fromEntries(
    INSTRUMENTS.map(({slug, units}) => [
      slug,
      Math.max(0, units - (held.get(slug) ?? 0)),
    ]),
  );
};
