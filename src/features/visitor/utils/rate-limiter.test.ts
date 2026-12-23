import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {
  CallerLimiter,
  RateLimiter,
} from '#/features/visitor/utils/rate-limiter';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('counts each caller apart and starts again with the next window', () => {
  const limiter = new RateLimiter(2, 60_000);

  expect(['a', 'a', 'a', 'b'].map((caller) => limiter.take(caller))).toEqual([
    0, 0, 60, 0,
  ]);

  vi.advanceTimersByTime(60_000);
  expect(limiter.take('a')).toBe(0);
});

it('forgets the oldest counts when there are too many, and not all', () => {
  const limiter = new RateLimiter(1, 60_000, 3);
  limiter.take('old');
  vi.advanceTimersByTime(60_000);
  // A window that starts again counts as new.
  for (const caller of ['a', 'old', 'b']) limiter.take(caller);
  limiter.take('c');

  expect(limiter.take('old')).toBeGreaterThan(0);
  expect(limiter.take('b')).toBeGreaterThan(0);
  expect(limiter.take('a')).toBe(0);
});

describe('a limit for each visitor, and a higher one for their address', () => {
  const takes = (
    limiter: CallerLimiter,
    count: number,
    caller: (index: number) => {visitor: string | null; address: string},
  ) =>
    Array.from({length: count}, (_, index) =>
      limiter.take(caller(index)),
    ).filter((wait) => wait === 0).length;

  it('stops one visitor and not the others in the room', () => {
    const limiter = new CallerLimiter(10);

    expect(takes(limiter, 500, () => ({visitor: 'ana', address: 'room'}))).toBe(
      10,
    );
    expect(takes(limiter, 5, () => ({visitor: 'ben', address: 'room'}))).toBe(
      5,
    );
  });

  it('follows a visitor to another address', () => {
    const limiter = new CallerLimiter(10);
    takes(limiter, 10, () => ({visitor: 'ana', address: 'home'}));

    expect(limiter.take({visitor: 'ana', address: 'train'})).toBeGreaterThan(0);
  });

  it('counts an address whatever cookies come from it', () => {
    const limiter = new CallerLimiter(10);
    const madeUp = (index: number) => ({
      visitor: `visitor-${index}`,
      address: 'one',
    });

    expect(takes(limiter, 200, madeUp)).toBe(50);
    expect(limiter.take({visitor: 'ben', address: 'two'})).toBe(0);
  });

  it('counts callers without a cookie as one visitor of their address', () => {
    const limiter = new CallerLimiter(10);

    expect(takes(limiter, 50, () => ({visitor: null, address: 'one'}))).toBe(
      10,
    );
    expect(limiter.take({visitor: null, address: 'two'})).toBe(0);
  });
});
