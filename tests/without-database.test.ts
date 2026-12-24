import {drizzle} from 'drizzle-orm/node-postgres';
import {Pool} from 'pg';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import type {MockInstance} from 'vitest';
import {getStock} from '#/features/catalog/server/stock.functions';
import {beginApproval} from '#/features/reservations/server/approvals.functions';
import {getReservations} from '#/features/reservations/server/reservations.functions';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

import {callFn, connectMcp, newVisitor, send} from './support/site';

// Nothing listens there, as when the database is down.
vi.mock('#/db/client.server', async () => ({
  db: drizzle(
    new Pool({connectionString: 'postgres://shop:secret@127.0.0.1:1/shop'}),
    {schema: await import('#/db/schema/index')},
  ),
}));

const RAW =
  /select|insert|delete from|reservation_item|ECONNREFUSED|:1\b.*shop/i;

let logged: MockInstance;
let ana = {cookie: '', id: ''};

beforeEach(async () => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  ana = await newVisitor();
});
afterEach(() => vi.restoreAllMocks());

const open = async (path: string) => {
  const response = await send(path, ana.cookie, {
    headers: {accept: 'text/html'},
  });
  return {status: response.status, html: await response.text()};
};

it.each([
  ['/catalog', 'Summit Anemometer'],
  ['/catalog?inStock=true', 'Summit Anemometer'],
  ['/instruments/night-compass', 'Night Compass'],
])(
  '%s shows what it knows, and that the stock is unknown',
  async (path, name) => {
    const {status, html} = await open(path);

    expect(status).toBe(200);
    expect(html).toContain(name);
    expect(html).toContain('Stock unknown');
    expect(html).not.toContain('Reserve one');
    expect(html).not.toMatch(/ECONNREFUSED|reservation_item/);
  },
);

it('/rob-the-shop opens, and says why no attack can start', async () => {
  const {status, html} = await open('/rob-the-shop');

  expect(status).toBe(200);
  expect(html).toContain('Rob this shop');
  expect(html).toContain('cannot tell what is in stock');
  expect(html).not.toMatch(/ECONNREFUSED|reservation_item/);
});

it('tells the browser in fixed words, and the log what happened', async () => {
  const failed = await Promise.allSettled([
    callFn(getStock, ana.cookie, undefined),
    callFn(getReservations, ana.cookie, undefined),
    callFn(beginApproval, ana.cookie, {
      items: [{slug: 'night-compass', quantity: 1}],
      newPasskey: false,
    }),
  ]);

  for (const result of failed) {
    expect(result.status).toBe('rejected');
    const {reason} = result as PromiseRejectedResult;
    expect(reason).toMatchObject({message: 'The shop could not do this.'});
    expect(
      JSON.stringify(reason, Object.getOwnPropertyNames(reason)),
    ).not.toMatch(RAW);
  }
  const reasons = logged.mock.calls.filter(
    ([words]) => words === 'A server function failed:',
  );
  expect(reasons).toHaveLength(3);
  expect(reasons.map(([, reason]) => String(reason)).join()).toContain(
    'reservation_item',
  );
});

it('opens the reservations, and says that they cannot be read', async () => {
  const {html} = await open('/reservations');

  expect(html).toContain('Your reservations');
  expect(html).toContain('cannot read your reservations now');
  expect(html).not.toContain('You have none yet');
  expect(html).not.toMatch(/ECONNREFUSED|reservation_item|visitor_id/);
});

it('answers a tool in fixed words', async () => {
  const client = await connectMcp(ana.cookie);

  expect(
    await client.callTool({name: TOOL.listReservations, arguments: {}}),
  ).toMatchObject({
    isError: true,
    content: [{text: 'The shop could not do this. Nothing was changed.'}],
  });
});

it('is well itself, and says apart from that how the database is', async () => {
  expect((await send('/api/health')).status).toBe(200);

  const database = await send('/api/health/database');
  expect(database.status).toBe(503);
  expect(await database.json()).toEqual({status: 'unavailable'});
});
