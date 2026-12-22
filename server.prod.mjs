// The production server: the built app behind srvx, with its static files.
import {resolve} from 'node:path';
import {serve} from 'srvx';
import {staticMiddleware} from 'srvx/static';

const {default: app} = await import(
  resolve(import.meta.dirname, 'dist/server/server.js')
);

// Only these proxies are believed about a caller's address. Anyone else could
// send a made-up one and get past the rate limit.
const proxies = process.env.TRUST_PROXY?.split(',').filter(Boolean) ?? [];
const trustProxy = proxies[0] === 'loopback' ? 'loopback' : proxies;

const server = serve({
  port: Number(process.env.PORT) || 5173,
  fetch: app.fetch,
  gracefulShutdown: true,
  trustProxy,
  middleware: [
    staticMiddleware({dir: resolve(import.meta.dirname, 'dist/client')}),
  ],
  error: (error) => {
    console.error(error);
    return new Response('Internal Server Error', {status: 500});
  },
});
await server.ready();
console.log(`Listening on ${server.url}`);
