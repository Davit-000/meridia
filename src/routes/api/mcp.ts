import {createFileRoute} from '@tanstack/react-router';

import {
  secondsToWait,
  siteOrigin,
  tooManyRequests,
} from '#/features/visitor/server/visitor.server';
import {mcpHandler} from '#/features/shop-tools/server/mcp-handler.server';

/** Browsers send Origin with a cross-site POST. Other MCP clients send none. */
const isForeignPage = (request: Request) => {
  const origin = request.headers.get('origin');
  return origin !== null && origin !== siteOrigin(request);
};

/** Whether the body is a list of calls. `src/start.ts` limits how long it is. */
const isBatch = async (request: Request) => {
  if (request.method !== 'POST') return false;
  try {
    return Array.isArray(await request.clone().json());
  } catch {
    // The handler says what is wrong with it.
    return false;
  }
};

/**
 * The versions of the protocol that we publish have no batches, and one would
 * count as a single request whatever is in it.
 */
const noBatches = () =>
  Response.json(
    {
      jsonrpc: '2.0',
      id: null,
      error: {
        code: -32600,
        message: 'Invalid Request: send one message at a time',
      },
    },
    {status: 400},
  );

export const Route = createFileRoute('/api/mcp')({
  server: {
    handlers: {
      // Also other methods, which the handler refuses in the protocol's words.
      ANY: async ({request}) => {
        if (isForeignPage(request)) {
          return new Response('Forbidden', {status: 403});
        }
        const wait = secondsToWait();
        if (wait > 0) return tooManyRequests(wait);
        return (await isBatch(request))
          ? noBatches()
          : mcpHandler.fetch(request);
      },
    },
  },
});
