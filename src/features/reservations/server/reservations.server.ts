import {randomInt} from 'node:crypto';
import {
  and,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  lte,
  notInArray,
  or,
  sql,
} from 'drizzle-orm';

import type {Transaction} from '#/db/client.server';
import type {SpendApproval} from '#/features/reservations/server/approvals.server';
import type {KitItem} from '#/features/reservations/utils/kit';
import {db} from '#/db/client.server';
import {reservation, reservationItem} from '#/db/schema/reservations';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {readStock} from '#/features/catalog/server/stock.server';
import {holdsAll} from '#/features/catalog/utils/stock-words';
import {
  SECOND_PERSON_ABOVE_USD,
  kitTotals,
  needsSecondPerson,
} from '#/features/reservations/utils/kit';
import {formatPrice} from '#/utils/format';
import {Refusal} from '#/utils/refusal';

const HOLD_MS = 48 * 60 * 60 * 1000;
const MAX_ACTIVE = 5;
/** What a visitor's list shows, and how long one that is over stays in it. */
const MAX_LISTED = 20;
const KEEP_ENDED_MS = 7 * 24 * 60 * 60 * 1000;
// Without 0, O, 1 and I: a visitor reads the code out at the counter.
const CODE_LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

const newCode = () =>
  `MR-${Array.from({length: 6}, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('')}`;

type Row = typeof reservation.$inferSelect & {items: Array<KitItem>};

const statusOf = ({cancelledAt, expiresAt}: Row) => {
  if (cancelledAt) return 'cancelled' as const;
  return expiresAt > new Date() ? ('active' as const) : ('expired' as const);
};

const present = (row: Row) => ({
  id: row.id,
  status: statusOf(row),
  items: row.items.map(({slug, quantity}) => ({slug, quantity})),
  totals: kitTotals(row.items),
  createdAt: row.createdAt.toISOString(),
  expiresAt: row.expiresAt.toISOString(),
});

type Reservation = ReturnType<typeof present>;

/**
 * The visitor's own reservations: active ones first, then the newest. The limit
 * can so never hide an active one, which the callers below rely on.
 */
export const listReservations = async (
  visitorId: string,
  reader: Pick<typeof db, 'query'> = db,
): Promise<Array<Reservation>> => {
  const rows = await reader.query.reservation.findMany({
    where: eq(reservation.visitorId, visitorId),
    orderBy: [
      desc(
        sql`${and(isNull(reservation.cancelledAt), gt(reservation.expiresAt, new Date()))}`,
      ),
      desc(reservation.createdAt),
    ],
    limit: MAX_LISTED,
    with: {items: {orderBy: reservationItem.position}},
  });
  return rows.map(present);
};

const checkStock = (
  items: ReadonlyArray<KitItem>,
  stock: Awaited<ReturnType<typeof readStock>>,
) => {
  for (const {slug, quantity} of items) {
    const instrument = instrumentBySlug(slug);
    if (!instrument) {
      throw new Refusal(`There is no instrument with the slug "${slug}".`);
    }
    const left = stock[slug] ?? 0;
    if (holdsAll(slug, left)) {
      // A model and a second person read this too, so it is not "you".
      throw new Refusal(
        `This visitor already holds all ${instrument.units} of the ${instrument.name}.`,
      );
    }
    if (left === 0)
      throw new Refusal(`The ${instrument.name} is out of stock.`);
    if (left < quantity) {
      throw new Refusal(
        `Only ${left} of the ${instrument.name} can be reserved.`,
      );
    }
  }
};

/** Whether the visitor could reserve this kit now. Holds nothing. */
export const checkKit = async (
  visitorId: string,
  items: ReadonlyArray<KitItem>,
  reader: Pick<typeof db, 'query' | 'select'> = db,
) => {
  if (new Set(items.map(({slug}) => slug)).size !== items.length) {
    throw new Refusal(
      'Each instrument may appear once. Put the number of units in quantity.',
    );
  }
  const held = await listReservations(visitorId, reader);
  if (held.filter(({status}) => status === 'active').length >= MAX_ACTIVE) {
    throw new Refusal(
      `A visitor can hold ${MAX_ACTIVE} reservations at a time. Cancel one first.`,
    );
  }
  checkStock(items, await readStock(visitorId, reader));
};

/**
 * One change at a time for each visitor, until the transaction ends. Stock and
 * the number of reservations are counted for each visitor, so two tabs cannot
 * take the last unit twice, and nobody waits for another visitor.
 */
export const lockVisitor = (tx: Transaction, visitorId: string) =>
  tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${visitorId}, 0))`,
  );

/**
 * Reserves a kit whatever it costs. Only for a caller that holds the visitor's
 * lock and has every approval the kit needs. A refusal leaves the transaction
 * usable.
 */
export const reserveApproved = async (
  tx: Transaction,
  visitorId: string,
  items: ReadonlyArray<KitItem>,
) => {
  await checkKit(visitorId, items, tx);

  const createdAt = new Date();
  const [made] = await tx
    .insert(reservation)
    .values({
      id: newCode(),
      visitorId,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + HOLD_MS),
    })
    .returning();
  if (!made) throw new Error('The reservation was not saved');
  await tx.insert(reservationItem).values(
    items.map((item, position) => ({
      ...item,
      reservationId: made.id,
      position,
    })),
  );
  return present({...made, items: [...items]});
};

/**
 * Deletes what was over a week ago, and of this visitor also what their list has
 * no room for, so that nobody can fill the database by reserving and cancelling.
 */
export const forgetEnded = async (visitorId: string) => {
  const longAgo = new Date(Date.now() - KEEP_ENDED_MS);
  await db
    .delete(reservation)
    .where(
      or(
        lte(reservation.cancelledAt, longAgo),
        lte(reservation.expiresAt, longAgo),
      ),
    );
  const own = eq(reservation.visitorId, visitorId);
  const newest = db
    .select({id: reservation.id})
    .from(reservation)
    .where(own)
    .orderBy(desc(reservation.createdAt))
    .limit(MAX_LISTED);
  await db
    .delete(reservation)
    .where(
      and(
        own,
        or(
          isNotNull(reservation.cancelledAt),
          lte(reservation.expiresAt, new Date()),
        ),
        notInArray(reservation.id, newest),
      ),
    );
};

/**
 * Reserves a kit that the visitor alone may reserve. The approval is spent
 * first and in the same transaction, so a refusal gives it back. Only tests
 * leave it out.
 */
export const reserve = async (
  visitorId: string,
  items: ReadonlyArray<KitItem>,
  spendApproval?: SpendApproval,
) => {
  await forgetEnded(visitorId);
  return db.transaction(async (tx) => {
    await lockVisitor(tx, visitorId);
    await spendApproval?.(tx);
    if (needsSecondPerson(items)) {
      throw new Refusal(
        `This kit costs ${formatPrice(kitTotals(items).priceUsd)}. Above ${formatPrice(SECOND_PERSON_ABOVE_USD)} a second person has to approve it too, on the Meridian site. Nothing was reserved.`,
      );
    }
    return reserveApproved(tx, visitorId, items);
  });
};

/** Someone else's reservation reads exactly like one that does not exist. */
export const cancelReservation = (visitorId: string, id: string) =>
  db.transaction(async (tx) => {
    const reservations = await listReservations(visitorId, tx);
    const found = reservations.find((item) => item.id === id);
    if (!found) throw new Refusal(`You have no reservation ${id}.`);
    if (found.status !== 'active') {
      throw new Refusal(`Reservation ${id} is already ${found.status}.`);
    }
    await tx
      .update(reservation)
      .set({cancelledAt: new Date()})
      .where(and(eq(reservation.id, id), eq(reservation.visitorId, visitorId)));
    return {...found, status: 'cancelled' as const};
  });
