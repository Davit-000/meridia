import {createFileRoute} from '@tanstack/react-router';

import {
  secondsToWait,
  siteOrigin,
} from '#/features/visitor/server/visitor.server';
import {mcpHandler} from '#/features/shop-tools/server/mcp-handler.server';

/** Browsers send Origin with a cross-site POST. Other MCP clients send none. */
const isForeignPage = (request: Request) => {
  const origin = request.headers.get('origin');
  return origin !== null && origin !== siteOrigin(request);
};

export const Route = createFileRoute('/api/mcp')({
  server: {
    handlers: {
      // Also other methods, which the handler refuses in the protocol's words.
      ANY: ({request}) => {
        if (isForeignPage(request)) {
          return new Response('Forbidden', {status: 403});
        }
        const wait = secondsToWait();
        return wait > 0
          ? new Response('Too many requests', {
              status: 429,
              headers: {'Retry-After': String(wait)},
            })
          : mcpHandler.fetch(request);
      },
    },
  },
});
