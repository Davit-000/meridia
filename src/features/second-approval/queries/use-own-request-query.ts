import type {QueryClient} from '@tanstack/react-query';

import {QueryObserver, queryOptions, useQuery} from '@tanstack/react-query';

import {readOwnRequest} from '#/features/second-approval/server/approval-requests.functions';
import {watchInterval} from '#/features/second-approval/utils/watch-interval';

/** Until the shop has said how it stands. */
const LOOK_MS = 5000;

/**
 * How a request to a second person stands. It is read again until it is over,
 * and rests while the tab is hidden. Whoever comes back to it reads it at once.
 */
export const ownRequestQuery = (id: string) =>
  queryOptions({
    queryKey: ['approval-request', id],
    queryFn: () => readOwnRequest({data: {id}}),
    staleTime: ({state: {data}}) =>
      data && data.state !== 'waiting' ? Infinity : 0,
    // The next look is the second try.
    retry: false,
    refetchInterval: ({state: {data}}) => {
      if (data === undefined) return LOOK_MS;
      return data?.state === 'waiting' ? watchInterval(data) : false;
    },
  });

export type OwnRequest = NonNullable<
  Awaited<ReturnType<typeof readOwnRequest>>
>;

export const useOwnRequestQuery = (id = '') =>
  useQuery({...ownRequestQuery(id), enabled: id !== ''});

/** Resolves once the request is over, or to null when the shop forgot it. */
export const whenOver = (
  queryClient: QueryClient,
  id: string,
  signal?: AbortSignal,
) =>
  new Promise<OwnRequest | null>((resolve, reject) => {
    const observer = new QueryObserver(queryClient, ownRequestQuery(id));
    const stop = observer.subscribe(({data}) => settle(data));
    const settle = (data: OwnRequest | null | undefined) => {
      if (data === undefined || data?.state === 'waiting') return;
      stop();
      resolve(data);
    };
    settle(observer.getCurrentResult().data);
    signal?.addEventListener('abort', () => {
      stop();
      reject(signal.reason as Error);
    });
  });
