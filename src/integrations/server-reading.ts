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

/** Whoever sees a skeleton sees it for this long. Less would be a flash. */
const SKELETON_MS = 300;

type Reading<TData, TSelected, TKey extends QueryKey> = UseQueryOptions<
  TData,
  Error,
  TSelected,
  TKey
>;

/**
 * Has the server answer in time for the page, or once its skeletons were seen
 * for long enough, and never just in between. After a link, the browser reads,
 * and React does the same there.
 */
const inTimeOrLater =
  (read: (context: any) => unknown) => async (context: unknown) => {
    const start = Date.now();
    try {
      return await read(context);
    } finally {
      const took = Date.now() - start;
      if (took > PATIENCE_MS) {
        const left = PATIENCE_MS + SKELETON_MS - took;
        await new Promise((resolve) => setTimeout(resolve, left));
      }
    }
  };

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
        queryClient.query({
          ...reading,
          ...(typeof window === 'undefined' &&
            typeof reading.queryFn === 'function' && {
              queryFn: inTimeOrLater(reading.queryFn),
            }),
          staleTime: 'static',
        }),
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
