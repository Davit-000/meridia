import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {migrate} from 'drizzle-orm/pglite/migrator';

import * as schema from '#/db/schema/index';
import {env} from '#/env.server';

// One connection per process: a data directory opened twice gets corrupted, and
// the dev server loads this module again after each change. `server.prod.mjs`
// closes it from here.
const shared = globalThis as typeof globalThis & {pglite?: PGlite};
shared.pglite ??= new PGlite(env.DATA_DIR);

export const db = drizzle(shared.pglite, {schema});

await migrate(db, {migrationsFolder: './drizzle'});
