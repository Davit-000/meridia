// Brings a Postgres server up to the schema of this build. The last step of a
// deploy: see `vercel.json`. PGlite does the same by itself when the app starts.
import {drizzle} from 'drizzle-orm/node-postgres';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
import {Client} from 'pg';

// Checks every variable, so a deploy fails here and not in front of visitors.
import {env} from '../src/env.server.ts';

const url = env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error('DATABASE_URL_UNPOOLED is missing');

const {hostname} = new URL(url);
const client = new Client({connectionString: url});
await client.connect();
try {
  // Two deploys at once take turns. The connection holds the lock until it ends.
  await client.query('select pg_advisory_lock(2)');

  // Production signs its database, and a Neon branch copies the signature. So a
  // preview can tell a branch from the original.
  const {rows} = await client.query<{owner: string | null}>(
    `select obj_description(to_regnamespace('drizzle'), 'pg_namespace') as owner`,
  );
  const isPreview = process.env.VERCEL_ENV === 'preview';
  if (isPreview && rows[0]?.owner === hostname) {
    throw new Error(
      'This preview is set to the production database. Give previews a Neon branch of their own.',
    );
  }

  await migrate(drizzle(client), {migrationsFolder: './drizzle'});
  if (!isPreview) {
    await client.query(
      `comment on schema drizzle is ${client.escapeLiteral(hostname)}`,
    );
  }
  console.log('The database is up to date.');
} finally {
  await client.end();
}
