// The production server: the built app behind srvx, with its static files.
import {resolve} from 'node:path';
import {serve} from 'srvx';
import {staticMiddleware} from 'srvx/static';

const {default: app} = await import(
  resolve(import.meta.dirname, 'dist/server/server.js')
);

// Only these proxies are believed about a caller's address. Anyone else could
// send a made-up one and get past the rate limit.
const proxies = process.env.TRUST_PROXY?.split(/[\s,]+/).filter(Boolean) ?? [];
const trustProxy = proxies[0] === 'loopback' ? 'loopback' : proxies;

const dir = resolve(import.meta.dirname, 'dist/client');
const files = staticMiddleware({dir});
// These have a hash of their content in the name, so they never change.
const hashedFiles = staticMiddleware({
  dir,
  maxAge: 365 * 24 * 60 * 60,
  immutable: true,
});

const server = serve({
  port: Number(process.env.PORT) || 5173,
  fetch: app.fetch,
  // Ours closes the database too: see `stop`.
  gracefulShutdown: false,
  trustProxy,
  middleware: [
    (request, next) =>
      new URL(request.url).pathname.startsWith('/assets/')
        ? hashedFiles(request, next)
        : files(request, next),
  ],
  error: (error) => {
    console.error(error);
    return new Response('Internal Server Error', {status: 500});
  },
});
await server.ready();

/** Answers the requests under way, for five seconds at most, then closes the database. */
const stop = async () => {
  setTimeout(() => server.close(true), 5000).unref();
  await server.close();
  await globalThis.pglite?.close();
};
process.once('SIGTERM', stop);
process.once('SIGINT', stop);

console.log(`Listening on ${server.url}`);
