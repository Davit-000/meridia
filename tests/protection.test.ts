import {expect, it} from 'vitest';

import {env} from '#/env.server';
import {beginApproval} from '#/features/reservations/server/approvals.functions';
import {
  decideRequest,
  openRequest,
} from '#/features/second-approval/server/approval-requests.functions';

import {newVisitor, send} from './support/site';

it.each([
  ['its origin', {origin: 'https://evil.example'}],
  ['the browser', {'sec-fetch-site': 'cross-site'}],
])(
  'refuses a server function to a site given away by %s',
  async (_by, headers) => {
    const {cookie} = await newVisitor();
    for (const {url} of [beginApproval, openRequest, decideRequest]) {
      const response = await send(url, cookie, {method: 'POST', headers});
      expect(response.status).toBe(403);
    }
  },
);

it.each(['GET', 'DELETE', 'OPTIONS'])(
  'answers %s on the MCP server as a server without sessions does',
  async (method) => {
    const response = await send('/api/mcp', '', {method});

    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
  },
);

it('decides on nothing when its address is only opened', async () => {
  const {cookie} = await newVisitor();
  const response = await send(decideRequest.url, cookie, {
    headers: {'sec-fetch-site': 'same-origin'},
  });

  expect(response.ok).toBe(false);
});

it('asks a caller that asks too often to wait', async () => {
  const call = () => send('/api/mcp', '', {method: 'POST'});
  expect((await call()).status).not.toBe(429);
  for (let count = 0; count < env.RATE_LIMIT_PER_MINUTE; count += 1) {
    await call();
  }
  const response = await call();

  expect(response.status).toBe(429);
  expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
});
