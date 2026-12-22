import {drizzle} from 'drizzle-orm/node-postgres';
import {Pool} from 'pg';

import * as schema from '#/db/schema/index';
import {env} from '#/env.server';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 5_000,
});
// Without a listener, an idle connection the server closes ends the process.
pool.on('error', (error) => console.warn('Lost a connection:', error.message));

export const db = drizzle(pool, {schema});
