import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import {RateLimiter} from '#/features/visitor/utils/rate-limiter';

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
