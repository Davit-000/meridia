import type {QueryState} from '@tanstack/react-query';

import {QueryObserver} from '@tanstack/react-query';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import {
  againAfterFailure,
  createQueryClient,
  hasFailed,
} from '#/integrations/query-client';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Watches a reading as a page would, and notes what the page could say. */
const watch = (read: () => Promise<string>) => {
  const said: Array<string> = [];
  const observer = new QueryObserver(createQueryClient(), {
    queryKey: ['reading'],
    queryFn: read,
    retry: false,
  });
  const say = () => {
    const result = observer.getCurrentResult();
    const now = result.data ?? (hasFailed(result) ? 'failed' : 'waiting');
    if (said.at(-1) !== now) said.push(now);
  };
  say();
  const stop = observer.subscribe(say);
  return {said, stop, refetch: observer.refetch};
};

it('stays failed while it is read again, until there is an answer', async () => {
  let down = true;
  const {said, stop, refetch} = watch(async () => {
    if (down) throw new Error('down');
    return 'frost';
  });
  await vi.advanceTimersByTimeAsync(1);
  await refetch();
  expect(said).toEqual(['waiting', 'failed']);

  down = false;
  await refetch();
  await vi.advanceTimersByTimeAsync(1);
  expect(said).toEqual(['waiting', 'failed', 'frost']);
  stop();
});

it('keeps what it knows when a later reading fails', async () => {
  let down = false;
  const {said, stop, refetch} = watch(async () => {
    if (down) throw new Error('down');
    return 'frost';
  });
  await vi.advanceTimersByTimeAsync(1);
  down = true;
  await refetch();

  expect(said).toEqual(['waiting', 'frost']);
  stop();
});

it.each([
  ['never without a failure', {errorUpdateCount: 0}, false],
  [
    'never while something older is shown',
    {data: 1, errorUpdateCount: 3},
    false,
  ],
  ['after 15 seconds at first', {errorUpdateCount: 1}, 15_000],
  ['later each time', {errorUpdateCount: 3}, 60_000],
  ['every five minutes in the end', {errorUpdateCount: 9}, 300_000],
])('asks again %s', (_when, state, ms) => {
  const query = {state: state as QueryState};
  expect(againAfterFailure(query as never)).toBe(ms);
});
