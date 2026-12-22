import {createFileRoute} from '@tanstack/react-router';

import {siteOrigin} from '#/features/visitor/server/visitor.server';

export const Route = createFileRoute('/.well-known/ai-catalog.json')({
  server: {
    handlers: {
      GET: ({request}) =>
        Response.json(
          {
            specVersion: '1.0',
            entries: [
              {
                identifier: `urn:air:${new URL(siteOrigin(request)).hostname}:mcp:meridian`,
                type: 'application/mcp-server-card+json',
                url: '/api/mcp/server-card',
              },
            ],
          },
          {
            headers: {
              'Content-Type': 'application/ai-catalog+json',
              'Access-Control-Allow-Origin': '*',
            },
          },
        ),
    },
  },
});
