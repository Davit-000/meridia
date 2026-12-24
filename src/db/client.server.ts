import type {PgDatabase, PgQueryResultHKT} from 'drizzle-orm/pg-core';

import type * as schema from '#/db/schema/index';
import {env} from '#/env.server';

/**
 * A Postgres server where there is an address for one, and Postgres inside the
 * process otherwise. Only the one in use is loaded.
 */
const source = env.DATABASE_URL
  ? await import('#/db/postgres.server')
  : await import('#/db/pglite.server');

export const db: PgDatabase<PgQueryResultHKT, typeof schema> = source.db;

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
