import {eq, sql} from 'drizzle-orm';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {db} from '#/db/client.server';
import {reservation} from '#/db/schema/reservations';
import {readStock} from '#/features/catalog/server/stock.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';

import {emptyDb} from './support/db';

const HOLD_MS = 48 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** There are five, and two of them cost less than what one visitor may spend. */
const tideGauges = (quantity: number) => [{slug: 'tide-gauge-mini', quantity}];
const tideGaugesLeft = async (visitorId: string | null = 'ana') =>
  (await readStock(visitorId))['tide-gauge-mini'];

/**
 * On a server, two calls at once both need an open connection. The first would
 * else be done before the second has one.
 */
const bothConnected = () => {
  const sleep = sql`select pg_sleep(0.05)`;
  return Promise.all([db.execute(sleep), db.execute(sleep)]);
};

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
    expect((await readStock('ana'))['night-compass']).toBe(22);
    expect(await listReservations('ana')).toEqual([made]);
  });

  it('takes nothing from the stock of another visitor', async () => {
    for (const quantity of [2, 2, 1])
      await reserve('ana', tideGauges(quantity));

    expect(await tideGaugesLeft('ana')).toBe(0);
    expect(await tideGaugesLeft('ben')).toBe(5);
    expect(await tideGaugesLeft(null)).toBe(5);
    expect((await reserve('ben', tideGauges(2))).status).toBe('active');
  });

  it('says who holds the last units, and that it is not the shop', async () => {
    for (const quantity of [2, 2]) await reserve('ana', tideGauges(quantity));
    await expect(reserve('ana', tideGauges(2))).rejects.toThrow(
      'Only 1 of the Tide Gauge Mini can be reserved.',
    );
    await reserve('ana', tideGauges(1));

    await expect(reserve('ana', tideGauges(1))).rejects.toThrow(
      'This visitor already holds all 5 of the Tide Gauge Mini.',
    );
  });

  it('gives a visitor who asks twice at once the last units once', async () => {
    await bothConnected();
    await reserve('ana', tideGauges(2));
    const results = await Promise.allSettled([
      reserve('ana', tideGauges(2)),
      reserve('ana', tideGauges(2)),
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

describe('what is over', () => {
  const compass = [{slug: 'night-compass', quantity: 1}];
  const later = (ms: number) =>
    vi.useFakeTimers({now: Date.now() + ms, toFake: ['Date']});
  const rowsOf = (visitorId: string) =>
    db.$count(reservation, eq(reservation.visitorId, visitorId));

  it('stays in the list for a week, and then goes for good', async () => {
    const cancelled = await reserve('ana', compass);
    await cancelReservation('ana', cancelled.id);
    const expired = await reserve('ana', compass);

    later(HOLD_MS + WEEK_MS - 1000);
    await reserve('ben', compass);
    expect((await listReservations('ana')).map(({id}) => id)).toEqual([
      expired.id,
    ]);

    later(2000);
    await reserve('ben', compass);
    expect(await listReservations('ana')).toEqual([]);
    expect(await rowsOf('ana')).toBe(0);
  });

  it('is kept for one visitor only as far as their list shows it', async () => {
    const active = await reserve('ana', compass);
    for (let count = 0; count < 25; count += 1) {
      const {id} = await reserve('ana', compass);
      await cancelReservation('ana', id);
    }
    await reserve('ana', compass);

    expect(await rowsOf('ana')).toBeLessThanOrEqual(22);
    expect((await listReservations('ana')).map(({id}) => id)).toContain(
      active.id,
    );
  });

  it('never takes an active one along', async () => {
    const {id} = await reserve('ana', compass);
    later(HOLD_MS - 1000);
    await reserve('ben', compass);

    expect((await listReservations('ana'))[0]).toMatchObject({
      id,
      status: 'active',
    });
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
