import {
  bigint,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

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
