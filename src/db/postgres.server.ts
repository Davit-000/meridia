import {attachDatabasePool} from '@vercel/functions';
import {drizzle} from 'drizzle-orm/node-postgres';
import {Pool} from 'pg';

import * as schema from '#/db/schema/index';
import {env} from '#/env.server';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 5_000,
});
// Neon closes idle connections when it goes to sleep. Without a listener that
// would end the process.
pool.on('error', (error) => console.warn('Lost a connection:', error.message));
// Closes them before Vercel suspends the function. Elsewhere it does nothing.
attachDatabasePool(pool);

export const db = drizzle(pool, {schema});
