import {createHash, createHmac, randomUUID} from 'node:crypto';
import {and, eq, gt, isNull, lte} from 'drizzle-orm';

import type {KitItem} from '#/features/reservations/utils/kit';
import {db} from '#/db/client.server';
import {approvalRequest} from '#/db/schema/approvals';
import {env} from '#/env.server';
import {requireApproval} from '#/features/reservations/server/approvals.server';
import {
  checkKit,
  lockStock,
  reserveApproved,
} from '#/features/reservations/server/reservations.server';
import {
  SECOND_PERSON_ABOVE_USD,
  kitTotals,
  needsSecondPerson,
} from '#/features/reservations/utils/kit';
import {REQUEST_LIFE_MS} from '#/features/second-approval/utils/watch-interval';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {formatPrice} from '#/utils/format';
import {Refusal} from '#/utils/refusal';

/** A laptop that was closed can still read how its request ended. */
const KEEP_MS = 24 * 60 * 60 * 1000;

type Row = typeof approvalRequest.$inferSelect;
export type Decision = 'approve' | 'refuse';

/**
 * Worked out from the id and our key, so that it is stored nowhere and the
 * visitor who asked can be shown the same link again. 192 bits.
 */
const secretOf = (id: string) =>
  createHmac('sha256', env.APPROVAL_TOKEN_KEY)
    .update(`approval-request:${id}`)
    .digest('base64url')
    .slice(0, 32);

const hashOf = (secret: string) =>
  createHash('sha256').update(secret).digest('hex');

const stateOf = ({outcome, expiresAt}: Row) =>
  outcome ??
  (expiresAt > new Date() ? ('waiting' as const) : ('expired' as const));

/** What the visitor who asked may see. */
const forVisitor = (row: Row) => ({
  id: row.id,
  secret: secretOf(row.id),
  state: stateOf(row),
  opened: row.openedAt !== null,
  items: row.items,
  priceUsd: row.priceUsd,
  expiresAt: row.expiresAt.toISOString(),
  problem: row.problem,
  reservationId: row.reservationId,
});

export type OwnRequest = ReturnType<typeof forVisitor>;

/** What someone with the link may see: the kit, and nothing of the visitor. */
const forSecondPerson = (row: Row, readerId: string) => {
  if (row.visitorId === readerId) return {state: 'own' as const};
  const state = stateOf(row);
  const kit = {items: row.items, priceUsd: row.priceUsd};
  if (state === 'waiting') {
    return {state, ...kit, expiresAt: row.expiresAt.toISOString()};
  }
  if (state === 'expired' || state === 'withdrawn') return {state};
  if (row.decidedBy !== readerId) return {state, byYou: false as const};
  return {
    state,
    byYou: true as const,
    ...kit,
    ...(row.problem && {problem: row.problem}),
  };
};

export type SharedRequest =
  ReturnType<typeof forSecondPerson> | {state: 'unknown'};

/**
 * Stores a kit that the visitor's passkey confirmed, to wait for a second
 * person. It takes the place of one that still waits.
 */
export const askSecondPerson = async (
  visitorId: string,
  items: ReadonlyArray<KitItem>,
  token: unknown,
) => {
  if (!needsSecondPerson(items)) {
    throw new Refusal(
      `A kit of up to ${formatPrice(SECOND_PERSON_ABOVE_USD)} needs no second person.`,
    );
  }
  // Before the token is spent, so a sold-out kit does not cost a passkey check.
  await checkKit(visitorId, items);
  await requireApproval(visitorId, token, {
    toolName: TOOL.reserveKit,
    arguments: {items},
  });

  const now = Date.now();
  await db
    .delete(approvalRequest)
    .where(lte(approvalRequest.expiresAt, new Date(now - KEEP_MS)));
  await db
    .update(approvalRequest)
    .set({outcome: 'withdrawn'})
    .where(
      and(
        eq(approvalRequest.visitorId, visitorId),
        isNull(approvalRequest.outcome),
        gt(approvalRequest.expiresAt, new Date(now)),
      ),
    );
  const id = randomUUID();
  await db.insert(approvalRequest).values({
    id,
    visitorId,
    secretHash: hashOf(secretOf(id)),
    items: [...items],
    priceUsd: kitTotals(items).priceUsd,
    expiresAt: new Date(now + REQUEST_LIFE_MS),
  });
  return {id};
};

const ownRow = (visitorId: string, id: string) =>
  and(eq(approvalRequest.id, id), eq(approvalRequest.visitorId, visitorId));

/** Someone else's request reads exactly like one that does not exist. */
export const readOwnRequest = async (visitorId: string, id: string) => {
  const [row] = await db
    .select()
    .from(approvalRequest)
    .where(ownRow(visitorId, id));
  return row ? forVisitor(row) : null;
};

/** Ends a request that still waits. Otherwise returns how it ended before. */
export const withdrawRequest = async (visitorId: string, id: string) => {
  await db
    .update(approvalRequest)
    .set({outcome: 'withdrawn'})
    .where(
      and(
        ownRow(visitorId, id),
        isNull(approvalRequest.outcome),
        gt(approvalRequest.expiresAt, new Date()),
      ),
    );
  return readOwnRequest(visitorId, id);
};

/** Shows a request to whoever has the link, and notes the first look at it. */
export const openRequest = async (
  readerId: string,
  secret: string,
): Promise<SharedRequest> => {
  const [row] = await db
    .select()
    .from(approvalRequest)
    .where(eq(approvalRequest.secretHash, hashOf(secret)));
  if (!row) return {state: 'unknown'};

  const seen = forSecondPerson(row, readerId);
  if (seen.state === 'waiting' && !row.openedAt) {
    await db
      .update(approvalRequest)
      .set({openedAt: new Date()})
      .where(
        and(eq(approvalRequest.id, row.id), isNull(approvalRequest.openedAt)),
      );
  }
  return seen;
};

/**
 * Takes the one decision a request allows, and reserves the kit with it. The
 * lock and the transaction are those of every reservation, so two decisions at
 * once make one reservation.
 */
export const decideRequest = (
  readerId: string,
  secret: string,
  decision: Decision,
): Promise<SharedRequest> =>
  db.transaction(async (tx) => {
    await lockStock(tx);
    // Also against a withdrawal, which does not take the lock.
    const [row] = await tx
      .select()
      .from(approvalRequest)
      .where(eq(approvalRequest.secretHash, hashOf(secret)))
      .for('update');
    if (!row) return {state: 'unknown'};

    const seen = forSecondPerson(row, readerId);
    if (seen.state !== 'waiting') return seen;

    const close = async (end: Partial<Row>) => {
      const [closed] = await tx
        .update(approvalRequest)
        .set({...end, decidedBy: readerId})
        .where(eq(approvalRequest.id, row.id))
        .returning();
      return forSecondPerson(closed!, readerId);
    };

    if (decision === 'refuse') return close({outcome: 'refused'});
    if (kitTotals(row.items).priceUsd !== row.priceUsd) {
      return close({
        outcome: 'failed',
        problem: 'The price of this kit changed in the meantime.',
      });
    }
    try {
      const made = await reserveApproved(tx, row.visitorId, row.items);
      return await close({outcome: 'approved', reservationId: made.id});
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return close({outcome: 'failed', problem: error.message});
    }
  });
