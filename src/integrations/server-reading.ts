import type {
  Query,
  QueryClient,
  QueryKey,
  UseQueryOptions,
} from '@tanstack/react-query';

import {use} from 'react';
import {noop, useQuery, useQueryClient} from '@tanstack/react-query';

import {inTime} from '#/utils/in-time';

/**
 * How long a page waits for what it can also show later. A database that is
 * awake answers in this time, and its page arrives in one piece.
 */
const PATIENCE_MS = 150;

type Reading<TData, TSelected, TKey extends QueryKey> = UseQueryOptions<
  TData,
  Error,
  TSelected,
  TKey
>;

/**
 * For the loader of a page: reads what the server knows, all at once, and does
 * not wait for long. What is late follows in the same response, or in the same
 * page after a link. It never fails: `useServerReading` tells how it went.
 */
export const startReading = async (
  queryClient: QueryClient,
  // Each has data of its own kind, and nothing here looks at it.
  ...readings: ReadonlyArray<Reading<any, any, any>>
) => {
  await inTime(
    Promise.allSettled(
      readings.map((reading) =>
        queryClient.query({...reading, staleTime: 'static'}),
      ),
    ),
    PATIENCE_MS,
  );
};

/** The first answer to each query, whatever it was. It never rejects. */
const firstAnswers = new WeakMap<Query, Promise<void>>();

const firstAnswerTo = (
  queryClient: QueryClient,
  reading: Reading<any, any, any>,
) => {
  const query = queryClient
    .getQueryCache()
    .build(queryClient, queryClient.defaultQueryOptions(reading));
  const known = firstAnswers.get(query);
  if (known) return known;
  const answer = queryClient
    .query({...reading, staleTime: 'static'})
    .then(noop, noop);
  firstAnswers.set(query, answer);
  return answer;
};

/**
 * What the server knows, for a part of the page inside `<Suspense>`. The part
 * waits for the first answer, which can also be a failure, and never again: see
 * `hasFailed`. `useSuspenseQuery` would throw a failure instead. The server
 * cannot catch it, and a part that was thrown away reads nothing again.
 */
export const useServerReading = <TData, TSelected, TKey extends QueryKey>(
  reading: Reading<TData, TSelected, TKey>,
) => {
  const queryClient = useQueryClient();
  const result = useQuery(reading);
  if (result.data === undefined && result.errorUpdateCount === 0) {
    use(firstAnswerTo(queryClient, reading));
  }
  return result;
};
