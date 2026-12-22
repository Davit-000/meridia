import type { IncomingMessage, ServerResponse } from 'node:http';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { SITE_TOOLS } from '../src/tools/definitions.ts';
import { runTool } from '../src/tools/run.ts';

function meridianServer(): Server {
  const server = new Server({ name: 'meridian', version: '0.1.0' }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: SITE_TOOLS }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const ran = runTool(params.name, params.arguments ?? {});
    if ('error' in ran) {
      return { isError: true, content: [{ type: 'text', text: ran.error }] };
    }
    return { content: [{ type: 'text', text: ran.text }] };
  });
  return server;
}

export async function handleMcp(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }
  const server = meridianServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  response.on('close', () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(request, response);
}
