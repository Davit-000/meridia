// Runs the build for Cloudflare in Cloudflare's own runtime, over a Postgres
// connection as Hyperdrive makes one. Its network and Neon are not in it.
import {once} from 'node:events';
import {connect, createServer} from 'node:net';

import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import {preview} from 'vite';

const PORT = 5195;

const database = new PGLiteSocketServer({
  db: await PGlite.create(),
  port: PORT + 1,
  maxConnections: 100,
});
await database.start();

// PGlite is one session, and two connections at once would get into each
// other's queries. So each waits until the one before it is closed.
let last: Promise<unknown> = Promise.resolve();
createServer((caller) => {
  caller.on('error', () => caller.destroy());
  const closed = once(caller, 'close');
  last = last.then(() => {
    if (caller.destroyed) return;
    const session = connect(PORT + 1);
    session.on('error', () => caller.destroy());
    caller.pipe(session).pipe(caller);
    return closed;
  });
}).listen(PORT, '127.0.0.1');

process.env.MIGRATION_DATABASE_URL = `postgres://postgres@127.0.0.1:${PORT}/postgres`;
await import('../../scripts/migrate.ts');

process.env.CLOUDFLARE = '1';
await preview({preview: {port: 5194, strictPort: true}});
