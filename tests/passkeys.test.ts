import {beforeEach, describe, expect, it} from 'vitest';

import {db} from '#/db/client.server';
import {passkey} from '#/db/schema/approvals';
import {
  beginApproval,
  finishApproval,
} from '#/features/reservations/server/approvals.functions';

import {emptyDb} from './support/db';
import {newDevice} from './support/passkey';
import {callFn, newVisitor} from './support/site';

const ITEMS = [{slug: 'night-compass', quantity: 1}];

let ana = {cookie: '', id: ''};

beforeEach(async () => {
  await emptyDb();
  ana = await newVisitor();
});

const begin = (newPasskey = false) =>
  callFn(beginApproval, ana.cookie, {items: ITEMS, newPasskey});

type Response = Parameters<typeof finishApproval>[0]['data']['response'];
const finish = (approvalId: string, response: Response) =>
  callFn(finishApproval, ana.cookie, {approvalId, response});

const register = async (
  device = newDevice(),
  change: (response: ReturnType<typeof device.register>) => object = (
    response,
  ) => response,
) => {
  const {approvalId, options} = await begin(true);
  return finish(
    approvalId,
    change(device.register(options.challenge)) as Response,
  );
};

const confirm = async (device: ReturnType<typeof newDevice>) => {
  const {approvalId, options} = await begin();
  return finish(approvalId, device.authenticate(options.challenge));
};

const APPROVED = {token: expect.stringMatching(/^v1\./)};

it('makes a passkey for a new visitor, and asks for it from then on', async () => {
  const device = newDevice();
  expect((await begin()).kind).toBe('register');
  expect(await register(device)).toEqual(APPROVED);

  expect((await begin()).kind).toBe('authenticate');
  expect(await confirm(device)).toEqual(APPROVED);
});

it('takes no answer from another device', async () => {
  await register();

  expect(await confirm(newDevice())).toEqual({
    problem: 'The passkey could not be verified.',
  });
});

describe('what the shop keeps of a passkey', () => {
  it('is only the ways to reach it that it knows', async () => {
    const transports = ['internal', 'pigeon', 'hybrid', 'internal'];
    await register(newDevice(), (response) => ({
      ...response,
      response: {...response.response, transports},
      note: 'x'.repeat(1000),
    }));

    const [kept] = await db.select().from(passkey);
    expect(kept).toMatchObject({
      visitorId: ana.id,
      transports: ['hybrid', 'internal'],
    });
    expect(JSON.stringify(kept).length).toBeLessThan(500);
  });

  it.each([
    ['a list that is far too long', Array.from({length: 100}, () => 'usb')],
    ['a word that is far too long', ['x'.repeat(1000)]],
    ['no list', 'usb'],
  ])('is nothing at all with %s', async (_name, transports) => {
    await expect(
      register(newDevice(), (response) => ({
        ...response,
        response: {...response.response, transports},
      })),
    ).rejects.toThrow();
    expect(await db.select().from(passkey)).toEqual([]);
  });

  it.each([
    ['an id', {id: 'x'.repeat(2000), rawId: 'x'.repeat(2000)}],
    ['a text that is not base64url', {id: 'a b', rawId: 'a b'}],
    ['another type', {type: 'password'}],
  ])('is nothing for an answer with %s out of bounds', async (_name, wrong) => {
    await expect(
      register(newDevice(), (response) => ({...response, ...wrong})),
    ).rejects.toThrow();
    expect(await db.select().from(passkey)).toEqual([]);
  });

  it('is five at most, and the newest always works', async () => {
    for (let count = 0; count < 5; count += 1) await register();
    expect(await db.$count(passkey)).toBe(5);

    const device = newDevice();
    expect(await register(device)).toEqual(APPROVED);
    expect(await db.$count(passkey)).toBeLessThanOrEqual(5);
    expect(await confirm(device)).toEqual(APPROVED);
  });

  it('leaves the passkey of another visitor alone', async () => {
    const device = newDevice();
    await register(device);
    const first = ana;
    ana = await newVisitor();

    expect(await register(device)).toHaveProperty('problem');
    expect(await db.select().from(passkey)).toMatchObject([
      {visitorId: first.id},
    ]);
  });
});
