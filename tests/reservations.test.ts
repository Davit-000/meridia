import {sql} from 'drizzle-orm';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {db} from '#/db/client.server';
import {readStock} from '#/features/catalog/server/stock.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';

import {emptyDb} from './support/db';

const HOLD_MS = 48 * 60 * 60 * 1000;

/** There are five, and two of them cost less than what one visitor may spend. */
const tideGauges = (quantity: number) => [{slug: 'tide-gauge-mini', quantity}];
const tideGaugesLeft = async () => (await readStock())['tide-gauge-mini'];

beforeEach(emptyDb);
afterEach(() => void vi.useRealTimers());

describe('reserving', () => {
  it('holds the units and adds up the kit', async () => {
    const made = await reserve('ana', [
      {slug: 'night-compass', quantity: 2},
      {slug: 'clarity-tube', quantity: 1},
    ]);

    expect(made).toMatchObject({
      status: 'active',
      totals: {priceUsd: 180, weightGrams: 264},
    });
    expect((await readStock())['night-compass']).toBe(22);
    expect(await listReservations('ana')).toEqual([made]);
  });

  it('gives the last units to one of two visitors who ask at once', async () => {
    // On a server, both need an open connection. The first would else be done
    // before the second has one.
    const sleep = sql`select pg_sleep(0.05)`;
    await Promise.all([db.execute(sleep), db.execute(sleep)]);

    await reserve('cem', tideGauges(2));
    const results = await Promise.allSettled([
      reserve('ana', tideGauges(2)),
      reserve('ben', tideGauges(2)),
    ]);

    expect(results.map(({status}) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(await tideGaugesLeft()).toBe(1);
  });

  it.each([
    ['an unknown one', [{slug: 'telescope', quantity: 1}], 'no instrument'],
    [
      'one that is sold out',
      [{slug: 'canopy-hygrometer', quantity: 1}],
      'out of stock',
    ],
    ['the same one twice', [...tideGauges(1), ...tideGauges(1)], 'once'],
  ])('refuses %s and holds nothing', async (_name, items, words) => {
    await expect(reserve('ana', items)).rejects.toThrow(words);
    expect(await listReservations('ana')).toEqual([]);
  });

  it('stops at five for one visitor', async () => {
    const compass = [{slug: 'night-compass', quantity: 1}];
    for (let count = 0; count < 5; count += 1) await reserve('ana', compass);

    await expect(reserve('ana', compass)).rejects.toThrow('5 reservations');
  });

  it('keeps an old active one in reach behind many cancelled ones', async () => {
    const compass = [{slug: 'night-compass', quantity: 1}];
    const old = await reserve('ana', tideGauges(1));
    for (let count = 0; count < 20; count += 1) {
      const {id} = await reserve('ana', compass);
      await cancelReservation('ana', id);
    }

    expect((await listReservations('ana'))[0]?.id).toBe(old.id);
    expect((await cancelReservation('ana', old.id)).status).toBe('cancelled');
  });

  it('puts the units back when the hold ends', async () => {
    await reserve('ana', tideGauges(2));
    expect(await tideGaugesLeft()).toBe(3);

    vi.useFakeTimers({now: Date.now() + HOLD_MS, toFake: ['Date']});

    expect(await tideGaugesLeft()).toBe(5);
    expect((await listReservations('ana'))[0]?.status).toBe('expired');
  });
});

describe('cancelling', () => {
  it('works once and only for the owner', async () => {
    const {id} = await reserve('ana', tideGauges(2));

    await expect(cancelReservation('ben', id)).rejects.toThrow(
      `You have no reservation ${id}.`,
    );
    expect((await cancelReservation('ana', id)).status).toBe('cancelled');
    expect(await tideGaugesLeft()).toBe(5);
    await expect(cancelReservation('ana', id)).rejects.toThrow(
      'already cancelled',
    );
  });
});
