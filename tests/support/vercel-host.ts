// Stands in for Vercel and Neon, so the browser tests run the build that goes
// online: the rules, files and function of `.vercel/output`, over a Postgres
// connection. Vercel's own network is not in it.
import {existsSync, readFileSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import type {RequestListener} from 'node:http';
import {extname, join, resolve} from 'node:path';

import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';

type Route = Readonly<{
  src?: string;
  dest?: string;
  status?: number;
  handle?: string;
  continue?: boolean;
  headers?: Record<string, string>;
}>;

const TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const port = Number(process.env.PORT);
const output = resolve(import.meta.dirname, '../../.vercel/output');
const {routes} = JSON.parse(
  readFileSync(join(output, 'config.json'), 'utf8'),
) as {routes: Array<Route>};

const database = new PGLiteSocketServer({
  db: await PGlite.create(),
  port: port + 1,
  maxConnections: 100,
});
await database.start();
process.env.DATABASE_URL = `postgres://postgres@127.0.0.1:${port + 1}/postgres`;
process.env.DATABASE_URL_UNPOOLED = process.env.DATABASE_URL;
await import('../../scripts/migrate.ts');

const entry = join(output, 'functions/__server.func/index.mjs');
const {default: runFunction} = (await import(entry)) as {
  default: RequestListener;
};

createServer((request, response) => {
  // Vercel sets these itself, whatever the caller sent. The caller's address is
  // the one a test names, since they all come from this machine.
  const {host = '', 'x-test-address': address = '127.0.0.1'} = request.headers;
  Object.assign(request.headers, {
    'x-forwarded-for': address,
    'x-forwarded-host': host,
    'x-forwarded-proto': host.startsWith('localhost') ? 'http' : 'https',
  });

  const {pathname} = new URL(request.url ?? '/', 'http://localhost');
  for (const route of routes) {
    if (route.handle === 'filesystem') {
      const file = join(output, 'static', pathname);
      if (!existsSync(file) || !statSync(file).isFile()) continue;
      response.setHeader('Content-Type', TYPES[extname(file)] ?? '');
      response.end(readFileSync(file));
      return;
    }
    if (!route.src || !new RegExp(`^(?:${route.src})$`).test(pathname)) {
      continue;
    }
    for (const [name, value] of Object.entries(route.headers ?? {})) {
      response.setHeader(name, value);
    }
    if (route.continue) continue;
    if (route.dest) return runFunction(request, response);
    response.writeHead(route.status ?? 404).end();
    return;
  }
}).listen(port);
