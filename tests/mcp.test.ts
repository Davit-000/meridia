import {
  APPROVAL_TOKEN_META,
  issueApprovalToken,
} from '@tensorpass/aiconnect/approval-token';
import {beforeEach, describe, expect, it} from 'vitest';

import {env} from '#/env.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

import {emptyDb} from './support/db';
import {connectMcp, newVisitor, send} from './support/site';

const KIT = {items: [{slug: 'night-compass', quantity: 1}]};

let ana = {cookie: '', id: ''};

beforeEach(async () => {
  await emptyDb();
  ana = await newVisitor();
});

const refusal = (words: string) => ({
  isError: true,
  content: [{text: expect.stringContaining(words)}],
});

describe('who gets which tools', () => {
  it('gives a caller without the cookie the reads and nothing else', async () => {
    const client = await connectMcp();
    const {tools} = await client.listTools();

    expect(tools.map(({name}) => name)).toEqual([
      TOOL.searchInstruments,
      TOOL.getInstrument,
      TOOL.compareInstruments,
      TOOL.searchGuides,
      TOOL.getGuide,
    ]);
  });

  it('labels the two writes a visitor gets as writes', async () => {
    const client = await connectMcp(ana.cookie);
    const {tools} = await client.listTools();
    const writes = tools.filter((tool) => !tool.annotations?.readOnlyHint);

    expect(writes.map(({name}) => name)).toEqual([
      TOOL.reserveKit,
      TOOL.cancelReservation,
    ]);
  });

  it('answers no page of another site', async () => {
    const response = await send('/api/mcp', ana.cookie, {
      method: 'POST',
      headers: {origin: 'https://evil.example'},
    });

    expect(response.status).toBe(403);
  });
});

describe('reading', () => {
  it.each(['auto', 'legacy'] as const)(
    'gives a client of the %s protocol text that equals the data',
    async (mode) => {
      const client = await connectMcp('', mode);
      const result = await client.callTool({
        name: TOOL.searchInstruments,
        arguments: {query: 'tide', limit: 1},
      });
      const [block] = result.content as Array<{text: string}>;

      expect(result.structuredContent).toMatchObject({
        instruments: [{slug: 'tide-gauge-mini', priceUsd: 180, available: 5}],
      });
      expect(JSON.parse(block?.text ?? '')).toEqual(result.structuredContent);
    },
  );

  it('tells each caller what they could reserve themselves', async () => {
    await reserve(ana.id, [{slug: 'tide-gauge-mini', quantity: 2}]);
    const available = async (cookie: string) => {
      const client = await connectMcp(cookie);
      const answers = await Promise.all([
        client.callTool({
          name: TOOL.searchInstruments,
          arguments: {query: 'tide', limit: 1},
        }),
        client.callTool({
          name: TOOL.compareInstruments,
          arguments: {slugs: ['tide-gauge-mini', 'night-compass']},
        }),
        client.callTool({
          name: TOOL.getInstrument,
          arguments: {slug: 'tide-gauge-mini'},
        }),
      ]);
      return answers.map(({structuredContent}) => {
        const {instruments, instrument} = structuredContent as {
          instruments?: Array<{available: number}>;
          instrument?: {available: number};
        };
        return (instrument ?? instruments![0]!).available;
      });
    };

    expect(await available(ana.cookie)).toEqual([3, 3, 3]);
    expect(await available((await newVisitor()).cookie)).toEqual([5, 5, 5]);
    expect(await available('')).toEqual([5, 5, 5]);
  });

  it.each([
    [TOOL.getInstrument, {slug: 'telescope'}, TOOL.searchInstruments],
    [TOOL.getGuide, {slug: 'cooking'}, TOOL.searchGuides],
    [TOOL.searchInstruments, {category: 'optics'}, 'category'],
  ])('tells the model how to correct %s', async (name, args, words) => {
    const client = await connectMcp();

    expect(await client.callTool({name, arguments: args})).toMatchObject(
      refusal(words),
    );
  });
});

describe('reserving', () => {
  const reserveWith = async (token?: string) => {
    const client = await connectMcp(ana.cookie);
    return client.callTool({
      name: TOOL.reserveKit,
      arguments: KIT,
      ...(token && {_meta: {[APPROVAL_TOKEN_META]: token}}),
    });
  };

  const tokenFor = (changes: object = {}) =>
    issueApprovalToken(
      {
        toolName: TOOL.reserveKit,
        arguments: KIT,
        visitorId: ana.id,
        expiresAt: Date.now() + 60_000,
        ...changes,
      },
      env.APPROVAL_TOKEN_KEY,
    );

  it('takes a token for exactly this call, once', async () => {
    const token = tokenFor();

    expect(await reserveWith(token)).toMatchObject({
      structuredContent: {reservation: {status: 'active'}},
    });
    expect(await reserveWith(token)).toMatchObject(refusal('replayed'));
    expect(await listReservations(ana.id)).toHaveLength(1);
  });

  it('lets one of two calls through that bring the same token at once', async () => {
    const token = tokenFor();
    const results = await Promise.all([reserveWith(token), reserveWith(token)]);

    expect(results.find(({isError}) => isError)).toMatchObject(
      refusal('replayed'),
    );
    expect(await listReservations(ana.id)).toHaveLength(1);
  });

  it('keeps the approval of a kit that it refuses, for a try after that', async () => {
    const held = [];
    for (let count = 0; count < 5; count += 1) {
      held.push(await reserve(ana.id, KIT.items));
    }
    const token = tokenFor();
    expect(await reserveWith(token)).toMatchObject(refusal('5 reservations'));

    await cancelReservation(ana.id, held[0]!.id);
    expect(await reserveWith(token)).toMatchObject({
      structuredContent: {reservation: {status: 'active'}},
    });
    await cancelReservation(ana.id, held[1]!.id);
    expect(await reserveWith(token)).toMatchObject(refusal('replayed'));
  });

  it('says that an approval was used before it says anything of the kit', async () => {
    const token = tokenFor();
    await reserveWith(token);
    for (let count = 0; count < 4; count += 1) {
      await reserve(ana.id, KIT.items);
    }

    expect(await reserveWith(token)).toMatchObject(refusal('replayed'));
  });

  it.each([
    ['no token', () => undefined, 'passkey'],
    ['a made-up token', () => 'v1.abc.def', 'refused'],
    [
      'a token of another visitor',
      () => tokenFor({visitorId: 'ben'}),
      'visitor',
    ],
    [
      'a token for a bigger kit',
      () =>
        tokenFor({arguments: {items: [{slug: 'night-compass', quantity: 3}]}}),
      'arguments',
    ],
    [
      'a token for another tool',
      () => tokenFor({toolName: TOOL.cancelReservation}),
      'tool',
    ],
  ])('refuses %s', async (_name, token, words) => {
    expect(await reserveWith(token())).toMatchObject(refusal(words));
    expect(await listReservations(ana.id)).toEqual([]);
  });
});
