import {
  APPROVAL_TOKEN_META,
  issueApprovalToken,
} from '@tensorpass/aiconnect/approval-token';
import {sql} from 'drizzle-orm';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {db} from '#/db/client.server';
import {approvalRequest} from '#/db/schema/approvals';
import {env} from '#/env.server';
import {readStock} from '#/features/catalog/server/stock.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';
import {
  askSecondPerson,
  decideRequest,
  openRequest,
  readOwnRequest,
  withdrawRequest,
} from '#/features/second-approval/server/approval-requests.server';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

import {emptyDb} from './support/db';
import {connectMcp, newVisitor} from './support/site';

const MINUTE = 60 * 1000;
/** Three compasses, thermometers and clinometers: 210 + 165 + 144 dollars. */
const CLASS_KIT = [
  'night-compass',
  'stream-thermometer',
  'slope-clinometer',
].map((slug) => ({slug, quantity: 3}));
const TWO_SEISMOGRAPHS = [{slug: 'pocket-seismograph', quantity: 2}];

const tokenFor = (visitorId: string, items: Array<object>) =>
  issueApprovalToken(
    {
      toolName: TOOL.reserveKit,
      arguments: {items},
      visitorId,
      expiresAt: Date.now() + MINUTE,
    },
    env.APPROVAL_TOKEN_KEY,
  );

const ask = async (visitorId = 'ana', items = CLASS_KIT) => {
  const {id} = await askSecondPerson(
    visitorId,
    items,
    tokenFor(visitorId, items),
  );
  const {secret} = (await readOwnRequest(visitorId, id))!;
  return {id, secret};
};

const nothingIsHeld = async () => {
  expect(await listReservations('ana')).toEqual([]);
  expect((await readStock('ana'))['night-compass']).toBe(24);
};

beforeEach(emptyDb);
afterEach(() => void vi.useRealTimers());

describe('the rule', () => {
  it('lets a kit of exactly the limit through and stops the next dollar', async () => {
    // 240 + 85 + 55 + 120, and then a clinometer in place of the thermometer.
    const at500 = [
      'ridge-altimeter',
      'trail-barometer',
      'stream-thermometer',
      'dusk-lux-meter',
    ].map((slug) => ({slug, quantity: 1}));

    expect((await reserve('ana', at500)).totals.priceUsd).toBe(500);
    await expect(reserve('ana', CLASS_KIT)).rejects.toThrow('second person');
    expect(await listReservations('ana')).toHaveLength(1);
  });

  it('holds on the MCP server for a visitor whose passkey confirmed it', async () => {
    const visitor = await newVisitor();
    const client = await connectMcp(visitor.cookie);
    const result = await client.callTool({
      name: TOOL.reserveKit,
      arguments: {items: CLASS_KIT},
      _meta: {[APPROVAL_TOKEN_META]: tokenFor(visitor.id, CLASS_KIT)},
    });

    expect(result).toMatchObject({
      isError: true,
      content: [{text: expect.stringContaining('second person')}],
    });
    expect(await listReservations(visitor.id)).toEqual([]);
  });

  it('asks nobody about a kit that needs no second person', async () => {
    const cheap = [{slug: 'night-compass', quantity: 1}];

    await expect(
      askSecondPerson('ana', cheap, tokenFor('ana', cheap)),
    ).rejects.toThrow('needs no second person');
  });
});

describe('asking', () => {
  it.each([
    ['no token', () => undefined, 'passkey'],
    ['a token of another visitor', () => tokenFor('ben', CLASS_KIT), 'visitor'],
    [
      'a token for another kit',
      () => tokenFor('ana', TWO_SEISMOGRAPHS),
      'arguments',
    ],
  ])('needs the passkey: %s', async (_name, token, words) => {
    await expect(askSecondPerson('ana', CLASS_KIT, token())).rejects.toThrow(
      words,
    );
    expect(await db.select().from(approvalRequest)).toEqual([]);
  });

  it('spends the token', async () => {
    const token = tokenFor('ana', CLASS_KIT);
    await askSecondPerson('ana', CLASS_KIT, token);

    await expect(askSecondPerson('ana', CLASS_KIT, token)).rejects.toThrow(
      'replayed',
    );
  });

  it('keeps the token of a kit that is not in stock', async () => {
    const sold = [...CLASS_KIT, {slug: 'canopy-hygrometer', quantity: 1}];
    const token = tokenFor('ana', sold);

    await expect(askSecondPerson('ana', sold, token)).rejects.toThrow(
      'out of stock',
    );
    await expect(askSecondPerson('ana', sold, token)).rejects.toThrow(
      'out of stock',
    );
  });

  it('keeps the token of a kit that it refuses, for a try after that', async () => {
    const held = [];
    for (let count = 0; count < 5; count += 1) {
      held.push(await reserve('ana', [{slug: 'dusk-lux-meter', quantity: 1}]));
    }
    const token = tokenFor('ana', CLASS_KIT);
    await expect(askSecondPerson('ana', CLASS_KIT, token)).rejects.toThrow(
      '5 reservations',
    );

    await cancelReservation('ana', held[0]!.id);
    expect(await askSecondPerson('ana', CLASS_KIT, token)).toMatchObject({
      id: expect.any(String),
    });
  });

  it('takes one of two calls that bring the same token at once', async () => {
    const token = tokenFor('ana', CLASS_KIT);
    const results = await Promise.allSettled([
      askSecondPerson('ana', CLASS_KIT, token),
      askSecondPerson('ana', CLASS_KIT, token),
    ]);

    expect(results.map(({status}) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(await db.select().from(approvalRequest)).toHaveLength(1);
  });

  it('stores no secret that opens the link', async () => {
    const {secret} = await ask();
    const [row] = await db.select().from(approvalRequest);

    expect(secret).toMatch(/^[\w-]{32}$/);
    expect(JSON.stringify(row)).not.toContain(secret);
  });

  it('gives the link to the visitor who asked and to nobody else', async () => {
    const {id} = await ask();

    expect(await readOwnRequest('ben', id)).toBeNull();
    expect(await withdrawRequest('ben', id)).toBeNull();
  });

  it('puts a new request in the place of the one before', async () => {
    const first = await ask();
    const second = await ask('ana', TWO_SEISMOGRAPHS);

    expect(await openRequest('ben', first.secret)).toEqual({
      state: 'withdrawn',
    });
    expect((await readOwnRequest('ana', second.id))?.state).toBe('waiting');
  });
});

describe('opening the link', () => {
  it('shows the kit, tells the visitor, and approves nothing', async () => {
    const {id, secret} = await ask();
    expect((await readOwnRequest('ana', id))?.opened).toBe(false);

    const seen = await openRequest('ben', secret);

    expect(seen).toEqual({
      state: 'waiting',
      items: CLASS_KIT,
      priceUsd: 519,
      expiresAt: expect.any(String),
    });
    expect(await readOwnRequest('ana', id)).toMatchObject({
      state: 'waiting',
      opened: true,
    });
    await nothingIsHeld();
  });

  it('does not count the visitor who asked as someone who opened it', async () => {
    const {id, secret} = await ask();

    expect(await openRequest('ana', secret)).toEqual({state: 'own'});
    expect((await readOwnRequest('ana', id))?.opened).toBe(false);
  });

  it('knows no made-up link', async () => {
    await ask();

    expect(await openRequest('ben', 'x'.repeat(32))).toEqual({
      state: 'unknown',
    });
    expect(await decideRequest('ben', 'x'.repeat(32), 'approve')).toEqual({
      state: 'unknown',
    });
  });
});

describe('deciding', () => {
  it('reserves the kit for the visitor who asked', async () => {
    const {id, secret} = await ask();

    expect(await decideRequest('ben', secret, 'approve')).toEqual({
      state: 'approved',
      byYou: true,
      items: CLASS_KIT,
      priceUsd: 519,
    });

    const [held] = await listReservations('ana');
    expect(held).toMatchObject({status: 'active', items: CLASS_KIT});
    expect(await listReservations('ben')).toEqual([]);
    expect(await readOwnRequest('ana', id)).toMatchObject({
      state: 'approved',
      reservationId: held?.id,
    });
  });

  it('takes no approval from the browser that asked', async () => {
    const {id, secret} = await ask();

    expect(await decideRequest('ana', secret, 'approve')).toEqual({
      state: 'own',
    });
    expect((await readOwnRequest('ana', id))?.state).toBe('waiting');
    await nothingIsHeld();
  });

  it('reserves nothing when the second person refuses, and stays refused', async () => {
    const {id, secret} = await ask();

    expect(await decideRequest('ben', secret, 'refuse')).toMatchObject({
      state: 'refused',
      byYou: true,
    });
    expect(await decideRequest('ben', secret, 'approve')).toMatchObject({
      state: 'refused',
    });
    expect((await readOwnRequest('ana', id))?.state).toBe('refused');
    await nothingIsHeld();
  });

  it('answers the same to someone whose first answer got lost', async () => {
    const {secret} = await ask();
    const first = await decideRequest('ben', secret, 'approve');

    expect(await decideRequest('ben', secret, 'approve')).toEqual(first);
    expect(await openRequest('ben', secret)).toEqual(first);
    expect(await listReservations('ana')).toHaveLength(1);
  });

  it('shows a used link to others without the kit', async () => {
    const {secret} = await ask();
    await decideRequest('ben', secret, 'approve');

    for (const answer of [
      await openRequest('cem', secret),
      await decideRequest('cem', secret, 'approve'),
    ]) {
      expect(answer).toEqual({state: 'approved', byYou: false});
    }
    expect(await listReservations('ana')).toHaveLength(1);
  });

  it('counts one of two decisions made at once', async () => {
    const {id, secret} = await ask();
    // On a server, both need an open connection, as in `reservations.test.ts`.
    const sleep = sql`select pg_sleep(0.05)`;
    await Promise.all([db.execute(sleep), db.execute(sleep)]);

    const answers = await Promise.all([
      decideRequest('ben', secret, 'approve'),
      decideRequest('cem', secret, 'approve'),
    ]);

    expect(
      answers.map((answer) => 'byYou' in answer && answer.byYou).sort(),
    ).toEqual([false, true]);
    expect(await listReservations('ana')).toHaveLength(1);
    expect((await readOwnRequest('ana', id))?.state).toBe('approved');
  });
});

it('settles a decision and a new request that come at once', async () => {
  for (let round = 0; round < 5; round += 1) {
    await emptyDb();
    const {secret} = await ask();
    const token = tokenFor('ana', TWO_SEISMOGRAPHS);
    const [decided, asked] = await Promise.all([
      decideRequest('ben', secret, 'approve'),
      askSecondPerson('ana', TWO_SEISMOGRAPHS, token),
    ]);

    // Whichever came first, the kit is reserved or the request was replaced.
    expect(['approved', 'withdrawn']).toContain(decided.state);
    expect(await listReservations('ana')).toHaveLength(
      decided.state === 'approved' ? 1 : 0,
    );
    expect((await readOwnRequest('ana', asked.id))?.state).toBe('waiting');
  }
});

describe('ending without a decision', () => {
  it('expires after ten minutes, also for someone who has it open', async () => {
    const {id, secret} = await ask();
    await openRequest('ben', secret);

    vi.useFakeTimers({now: Date.now() + 10 * MINUTE, toFake: ['Date']});

    expect((await readOwnRequest('ana', id))?.state).toBe('expired');
    expect(await decideRequest('ben', secret, 'approve')).toEqual({
      state: 'expired',
    });
    await nothingIsHeld();
  });

  it('can be withdrawn while the second person looks at it', async () => {
    const {id, secret} = await ask();
    await openRequest('ben', secret);

    expect((await withdrawRequest('ana', id))?.state).toBe('withdrawn');
    expect(await decideRequest('ben', secret, 'approve')).toEqual({
      state: 'withdrawn',
    });
    await nothingIsHeld();
  });

  it('says so when it is too late to withdraw', async () => {
    const {id, secret} = await ask();
    await decideRequest('ben', secret, 'approve');

    expect((await withdrawRequest('ana', id))?.state).toBe('approved');
  });

  it('is not touched by what others reserve meanwhile', async () => {
    const {secret} = await ask('ana', TWO_SEISMOGRAPHS);
    await reserve('ben', [{slug: 'pocket-seismograph', quantity: 1}]);
    await reserve('ben', [{slug: 'pocket-seismograph', quantity: 1}]);

    expect(await decideRequest('ben', secret, 'approve')).toMatchObject({
      state: 'approved',
    });
    expect((await readStock('ana'))['pocket-seismograph']).toBe(1);
    expect((await readStock('ben'))['pocket-seismograph']).toBe(1);
  });

  it('tells both when the visitor who asked took the units meanwhile', async () => {
    const {id, secret} = await ask('ana', TWO_SEISMOGRAPHS);
    await reserve('ana', [{slug: 'pocket-seismograph', quantity: 1}]);
    await reserve('ana', [{slug: 'pocket-seismograph', quantity: 1}]);

    const problem = 'Only 1 of the Pocket Seismograph can be reserved.';
    expect(await decideRequest('ben', secret, 'approve')).toMatchObject({
      state: 'failed',
      problem,
    });
    expect(await readOwnRequest('ana', id)).toMatchObject({
      state: 'failed',
      problem,
    });
    expect(await listReservations('ana')).toHaveLength(2);
  });

  it('reserves nothing at a price the second person was not shown', async () => {
    const {secret} = await ask();
    await db.update(approvalRequest).set({priceUsd: 501});

    expect(await decideRequest('ben', secret, 'approve')).toMatchObject({
      state: 'failed',
      problem: expect.stringContaining('price'),
    });
    await nothingIsHeld();
  });

  it('still tells a laptop that comes back hours later', async () => {
    const {id, secret} = await ask();
    await decideRequest('ben', secret, 'approve');

    vi.useFakeTimers({now: Date.now() + 5 * 60 * MINUTE, toFake: ['Date']});
    await ask('cem');

    expect((await readOwnRequest('ana', id))?.state).toBe('approved');
  });
});
