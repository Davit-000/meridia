import {createHash} from 'node:crypto';
import server from '@tanstack/react-start/server-entry';
import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';

export const ORIGIN = 'http://localhost:5173';

/** Sends a request to the whole app, as a browser holding this cookie would. */
export const send = async (
  path: string,
  cookie = '',
  init: RequestInit = {},
) => {
  const headers = new Headers(init.headers);
  if (cookie) headers.set('cookie', cookie);
  return server.fetch(new Request(new URL(path, ORIGIN), {...init, headers}));
};

/** Opens a page as someone new and keeps the cookie the site gives them. */
export const newVisitor = async () => {
  const response = await send('/guides', '', {headers: {accept: 'text/html'}});
  const cookie = response.headers.getSetCookie()[0]?.split(';')[0] ?? '';
  const id = createHash('sha256')
    .update(cookie.split('=')[1] ?? '')
    .digest('hex');
  return {cookie, id};
};

/** The site's MCP server, through the client AI Connect uses in the page. */
export const connectMcp = async (
  cookie = '',
  mode: 'auto' | 'legacy' = 'auto',
) => {
  const client = new Client(
    {name: 'test', version: '1'},
    {versionNegotiation: {mode}},
  );
  const transport = new StreamableHTTPClientTransport(
    new URL('/api/mcp', ORIGIN),
    {fetch: (url, init) => send(String(url), cookie, init)},
  );
  await client.connect(transport);
  return client;
};
