import {describe, expect, it} from 'vitest';

import {env} from '#/env.server';
import {getStock} from '#/features/catalog/server/stock.functions';
import {getReservations} from '#/features/reservations/server/reservations.functions';
import {beginApproval} from '#/features/reservations/server/approvals.functions';
import {
  decideRequest,
  openRequest,
} from '#/features/second-approval/server/approval-requests.functions';

import {callFn, connectMcp, newVisitor, send} from './support/site';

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

describe('a body that is too large', () => {
  const large = 'x'.repeat(65 * 1024);
  const inParts = () =>
    new ReadableStream({
      start: (controller) => {
        const part = new TextEncoder().encode('x'.repeat(1024));
        for (let count = 0; count < 65; count += 1) controller.enqueue(part);
        controller.close();
      },
    });
  const post = (path: string, cookie: string, init: object) =>
    send(path, cookie, {
      method: 'POST',
      headers: {
        origin: 'http://localhost:5173',
        'content-type': 'application/json',
      },
      ...init,
    });

  it.each([
    ['with its length', () => ({body: large})],
    ['without its length', () => ({body: inParts(), duplex: 'half'})],
  ])('is refused %s', async (_name, init) => {
    const {cookie} = await newVisitor();
    for (const path of [beginApproval.url, '/api/mcp', '/catalog']) {
      expect((await post(path, cookie, init())).status, path).toBe(413);
    }
  });

  it('says nothing about one that is not', async () => {
    const {cookie} = await newVisitor();
    const {kind} = await callFn(beginApproval, cookie, {
      items: [{slug: 'night-compass', quantity: 1}],
      newPasskey: false,
    });

    expect(kind).toBe('register');
  });
});

describe('a batch of calls', () => {
  const call = (id: number) => ({
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: {name: 'search_guides', arguments: {query: 'battery'}},
  });
  const post = async (body: unknown) =>
    send('/api/mcp', (await newVisitor()).cookie, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-11-25',
      },
      body: JSON.stringify(body),
    });

  it('is refused in the words of the protocol, also with one call in it', async () => {
    for (const batch of [[call(1), call(2)], [call(1)], []]) {
      const response = await post(batch);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        jsonrpc: '2.0',
        id: null,
        error: {code: -32600},
      });
    }
  });

  it('leaves single calls alone', async () => {
    expect((await post(call(1))).status).toBe(200);
    const client = await connectMcp((await newVisitor()).cookie, 'legacy');
    expect((await client.listTools()).tools.length).toBeGreaterThan(0);
  });
});

describe('a refusal to wait', () => {
  const until429 = async (path: string, cookie: string, init: RequestInit) => {
    for (let count = 0; count < 200; count += 1) {
      const response = await send(path, cookie, init);
      if (response.status === 429) return {count, response};
    }
    return null;
  };
  const sameOrigin = {'sec-fetch-site': 'same-origin'};

  it.each([
    ['the stock', getStock],
    ['reservations', getReservations],
  ])('meets who reads %s too often, with the time', async (_name, {url}) => {
    const {cookie} = await newVisitor();
    const stopped = await until429(url, cookie, {headers: sameOrigin});

    expect(stopped?.count).toBeGreaterThan(50);
    expect(
      Number(stopped?.response.headers.get('retry-after')),
    ).toBeGreaterThan(0);
  });

  it('shows the shop without its stock, and not an error', async () => {
    const {cookie} = await newVisitor();
    await until429(getStock.url, cookie, {headers: sameOrigin});
    const page = await send('/catalog', cookie, {
      headers: {accept: 'text/html'},
    });

    expect(page.status).toBe(200);
    expect(await page.text()).toContain('Stock unknown');

    const own = await send('/reservations', cookie, {
      headers: {accept: 'text/html'},
    });
    expect(await own.text()).toContain('cannot read your reservations');
  });

  it('never meets a reader without the cookie, who costs nothing', async () => {
    expect(await until429(getStock.url, '', {headers: sameOrigin})).toBeNull();
  });

  it('reaches the page as an answer with a status', async () => {
    const {cookie} = await newVisitor();
    const begin = () =>
      callFn(beginApproval, cookie, {
        items: [{slug: 'night-compass', quantity: 1}],
        newPasskey: false,
      });
    for (let count = 0; count < env.RATE_LIMIT_PER_MINUTE; count += 1) {
      await begin();
    }

    await expect(begin()).rejects.toMatchObject({status: 429});
  });
});
