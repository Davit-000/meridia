import {createFileRoute} from '@tanstack/react-router';

import {siteOrigin} from '#/features/visitor/server/visitor.server';
import {SERVER_CARD} from '#/features/shop-tools/server/mcp-handler.server';

/** Tells the TensorPass app and other MCP clients where the tools are. */
export const Route = createFileRoute('/api/mcp_/server-card')({
  server: {
    handlers: {
      GET: ({request}) =>
        Response.json(
          {
            ...SERVER_CARD,
            remotes: [
              {
                type: 'streamable-http',
                url: `${siteOrigin(request)}/api/mcp`,
                supportedProtocolVersions: [
                  '2026-07-28',
                  '2025-11-25',
                  '2025-06-18',
                ],
              },
            ],
          },
          {
            headers: {
              'Content-Type': 'application/mcp-server-card+json',
              'Access-Control-Allow-Origin': '*',
            },
          },
        ),
    },
  },
});
