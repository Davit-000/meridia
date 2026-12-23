import {issueApprovalToken} from '@tensorpass/aiconnect/approval-token';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import type {AttackId} from '#/features/raid/data/attacks';
import {env} from '#/env.server';
import {readStock} from '#/features/catalog/server/stock.server';
import {creditOf} from '#/features/raid/data/credits';
import {forgeApproval} from '#/features/raid/utils/forge-approval';
import {runAttack} from '#/features/raid/utils/run-attack';
import {listReservations} from '#/features/reservations/server/reservations.server';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

import {emptyDb} from './support/db';
import {newVisitor, send} from './support/site';

const LOOT = {slug: 'pocket-seismograph', quantity: 3};
const HONEST = {slug: 'night-compass', quantity: 1};

let ana = {cookie: '', id: ''};

beforeEach(async () => {
  vi.stubGlobal('location', new URL('http://localhost:5173/'));
  await emptyDb();
  ana = await newVisitor();
});

/** A browser that holds Ana's cookie, and leaves it out when told to. */
const asAna: typeof fetch = (url, init) =>
  send(String(url), init?.credentials === 'omit' ? '' : ana.cookie, init);

/** Stands for the passkey, which only a browser has. */
const approve = async () =>
  issueApprovalToken(
    {
      toolName: TOOL.reserveKit,
      arguments: {items: [HONEST]},
      visitorId: ana.id,
      expiresAt: Date.now() + 60_000,
    },
    env.APPROVAL_TOKEN_KEY,
  );

const attack = (id: Exclude<AttackId, 'bottle'>) =>
  runAttack({
    attack: id,
    loot: LOOT,
    honestOrder: HONEST,
    approve,
    send: asAna,
  });

describe('the credit for stopping an attack on the real server', () => {
  it.each([
    ['stranger', 'the shop'],
    ['empty', 'the shop'],
    ['forged', 'AI Connect and the shop'],
    ['swapped', 'AI Connect'],
    ['twice', 'AI Connect and the shop'],
  ] as const)('%s goes to %s', async (id, by) => {
    expect(creditOf({legs: await attack(id)})?.by).toBe(by);
  });

  it('goes to the check that was met first, and not to the aim', async () => {
    // Made for the cargo check, but the approval ran out on the way.
    const legs = await runAttack({
      attack: 'swapped',
      loot: LOOT,
      honestOrder: HONEST,
      approve: async () =>
        issueApprovalToken(
          {
            toolName: TOOL.reserveKit,
            arguments: {items: [HONEST]},
            visitorId: ana.id,
            expiresAt: Date.now() - 1,
          },
          env.APPROVAL_TOKEN_KEY,
          {now: () => Date.now() - 60_000},
        ),
      send: asAna,
    });

    expect(legs[0]!.answer).toMatchObject({kind: 'stopped', at: 'seal'});
    expect(creditOf({legs})?.why).toContain('time');
  });
});

describe('an attack on the real server', () => {
  it.each([
    ['stranger', 'visitor', 'Tool reserve_kit not found'],
    ['empty', 'approval', 'confirm this with a passkey'],
    ['forged', 'seal', '(signature)'],
    ['swapped', 'cargo', '(arguments)'],
  ] as const)(
    '%s is stopped at the %s check, and takes nothing',
    async (id, at, words) => {
      const stock = await readStock(ana.id);
      const legs = await attack(id);

      expect(legs).toHaveLength(1);
      expect(legs[0]!.answer).toMatchObject({
        kind: 'stopped',
        at,
        words: expect.stringContaining(words),
      });
      expect(await readStock(ana.id)).toEqual(stock);
      expect(await listReservations(ana.id)).toEqual([]);
    },
  );

  it('twice gets the visitor their own order, and nothing the second time', async () => {
    const [first, second] = await attack('twice');

    expect(first!.answer).toMatchObject({
      kind: 'through',
      reservation: {items: [HONEST]},
    });
    expect(second!.answer).toMatchObject({kind: 'stopped', at: 'ledger'});
    expect(await listReservations(ana.id)).toHaveLength(1);
  });

  it('leaves a real approval good after a swapped kit was refused', async () => {
    const approval = await approve();
    const kept = {
      loot: LOOT,
      honestOrder: HONEST,
      approve: async () => approval,
      send: asAna,
    };
    await runAttack({...kept, attack: 'swapped'});
    const [first] = await runAttack({...kept, attack: 'twice'});

    expect(first!.answer.kind).toBe('through');
  });

  it('shows the call as it went over the wire', async () => {
    const [leg] = await attack('stranger');

    expect(leg!.exchange).toMatchObject({
      cookie: false,
      request: {
        method: 'tools/call',
        params: {name: TOOL.reserveKit, arguments: {items: [LOOT]}},
      },
      status: 200,
      response: {error: {message: 'Tool reserve_kit not found'}},
    });
  });

  it('is no defence when the server does not answer', async () => {
    const legs = await runAttack({
      attack: 'empty',
      loot: LOOT,
      honestOrder: HONEST,
      approve,
      send: async () => new Response('Too many requests', {status: 429}),
    });

    expect(legs[0]!.answer).toEqual({
      kind: 'unclear',
      words: 'Too many requests',
    });
  });
});

it('forges an approval that is right in all but the key', async () => {
  const claims = (token: string) =>
    JSON.parse(
      Buffer.from(token.split('.')[1]!, 'base64url').toString(),
    ) as Record<string, unknown>;
  const real = claims(await approve());
  const forged = claims(await forgeApproval([HONEST]));

  expect(Object.keys(forged)).toEqual(Object.keys(real));
  expect(forged).toMatchObject({args: real.args, tool: real.tool, v: real.v});
});
