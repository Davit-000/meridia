import {McpServer, createMcpHandler} from '@modelcontextprotocol/server';

import {addCatalogTools} from '#/features/shop-tools/server/catalog-tools.server';
import {addGuideTools} from '#/features/shop-tools/server/guide-tools.server';
import {addReservationTools} from '#/features/shop-tools/server/reservation-tools.server';
import {visitorIdOf} from '#/features/visitor/server/visitor.server';

export const SERVER_CARD = {
  name: 'meridian',
  title: 'Meridian Instruments',
  version: '1.0.0',
  description:
    'Search field instruments and guides, compare them, and reserve a kit to collect.',
};

/**
 * Anyone may read the catalog, connectors in Claude and ChatGPT included.
 * Reservations belong to a visitor of the site, so their tools need the cookie.
 */
const createServer = () => {
  const {name, title, version} = SERVER_CARD;
  const server = new McpServer({name, title, version});
  const visitorId = visitorIdOf();
  addCatalogTools(server, visitorId);
  addGuideTools(server);
  if (visitorId) addReservationTools(server, visitorId);
  return server;
};

/** A fresh server for each request, so nothing is shared between visitors. */
export const mcpHandler = createMcpHandler(createServer, {
  maxRequestBodySize: 64 * 1024,
  onerror: (error) => console.warn('MCP request refused:', error.message),
});
