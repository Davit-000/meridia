import {
  bigint,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

import type {KitItem} from '#/features/reservations/utils/kit';
import {reservation} from '#/db/schema/reservations';

/** A visitor's passkey. The public key is kept as base64url text. */
export const passkey = pgTable(
  'passkey',
  {
    id: text('id').primaryKey(),
    visitorId: text('visitor_id').notNull(),
    publicKey: text('public_key').notNull(),
    counter: bigint('counter', {mode: 'number'}).notNull(),
    transports: jsonb('transports').$type<Array<string>>().notNull(),
  },
  (table) => [index('passkey_visitor_idx').on(table.visitorId)],
);

export const challengeKind = pgEnum('challenge_kind', [
  'register',
  'authenticate',
]);

/** One question to a passkey, for one call with exactly these arguments. */
export const approvalChallenge = pgTable('approval_challenge', {
  id: text('id').primaryKey(),
  visitorId: text('visitor_id').notNull(),
  kind: challengeKind('kind').notNull(),
  challenge: text('challenge').notNull(),
  toolName: text('tool_name').notNull(),
  arguments: jsonb('arguments').$type<Record<string, unknown>>().notNull(),
  expiresAt: timestamp('expires_at', {withTimezone: true}).notNull(),
});

/** Approval tokens that were used, kept until they would have expired. */
export const spentToken = pgTable('spent_token', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', {withTimezone: true}).notNull(),
});

export const requestOutcome = pgEnum('request_outcome', [
  'approved',
  'refused',
  'withdrawn',
  'failed',
]);

/**
 * A kit that waits for a second person. The visitor's passkey has confirmed it
 * before the row is written. Of the secret in the link only the hash is here.
 */
export const approvalRequest = pgTable(
  'approval_request',
  {
    id: text('id').primaryKey(),
    visitorId: text('visitor_id').notNull(),
    secretHash: text('secret_hash').notNull().unique(),
    items: jsonb('items').$type<Array<KitItem>>().notNull(),
    /** What the second person is shown. A later price ends the request. */
    priceUsd: integer('price_usd').notNull(),
    expiresAt: timestamp('expires_at', {withTimezone: true}).notNull(),
    openedAt: timestamp('opened_at', {withTimezone: true}),
    /** Empty while it waits, and written once. */
    outcome: requestOutcome('outcome'),
    /** The visitor whose browser decided. */
    decidedBy: text('decided_by'),
    /** Why an approved kit could not be reserved. */
    problem: text('problem'),
    reservationId: text('reservation_id').references(() => reservation.id, {
      onDelete: 'set null',
    }),
  },
  (table) => [index('approval_request_visitor_idx').on(table.visitorId)],
);
