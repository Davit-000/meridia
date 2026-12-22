// Brings a Postgres server up to the schema of this folder, before a deploy.
// PGlite does the same by itself when the app starts.
import {drizzle} from 'drizzle-orm/node-postgres';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
import {Client} from 'pg';

const url = process.env.MIGRATION_DATABASE_URL;
if (!url) throw new Error('MIGRATION_DATABASE_URL is missing');
if (new URL(url).hostname.includes('-pooler.')) {
  throw new Error('Migrations need the direct address, without -pooler');
}

const client = new Client({
  // `require` checks the certificate too, but `pg` warns that this will change.
  connectionString: url.replace('sslmode=require', 'sslmode=verify-full'),
});
await client.connect();
try {
  // Two at once take turns. The connection holds the lock until it ends.
  await client.query('select pg_advisory_lock(2)');
  await migrate(drizzle(client), {migrationsFolder: './drizzle'});
  console.log('The database is up to date.');
} finally {
  await client.end();
}
