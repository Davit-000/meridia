import {env} from 'cloudflare:workers';
import {drizzle} from 'drizzle-orm/node-postgres';
import {Pool} from 'pg';

import * as schema from '#/db/schema/index';

const open = () => {
  const {connectionString} = env.HYPERDRIVE;
  // A connection belongs to the request that opened it, so none is used again
  // and none is waited for. Hyperdrive keeps the real ones open.
  const pool = new Pool({
    connectionString,
    maxUses: 1,
    max: Infinity,
    // A page that waits for a database that is away shows itself without it.
    connectionTimeoutMillis: 10_000,
  });
  return drizzle(pool, {schema});
};

let opened: ReturnType<typeof open> | undefined;

/**
 * Takes the place of `client.server.ts` in the build for Cloudflare, see
 * `vite.config.ts`. Opened late, since Hyperdrive has no address before the
 * first request.
 */
export const db = new Proxy({} as ReturnType<typeof open>, {
  get: (_, key) => Reflect.get((opened ??= open()), key) as unknown,
});
