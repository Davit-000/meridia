import type { Connect, Plugin } from 'vite';
import { handleMcp } from './mcpServer.ts';

const serveMcp: Connect.NextHandleFunction = (request, response, next) => {
  handleMcp(request, response).catch(next);
};

function addRoutes(middlewares: Connect.Server): void {
  middlewares.use('/api/mcp', serveMcp);
}

export function meridianMcp(): Plugin {
  return {
    name: 'meridian-mcp',
    configureServer: (server) => addRoutes(server.middlewares),
    configurePreviewServer: (server) => addRoutes(server.middlewares),
  };
}
