import type {Query} from '@tanstack/react-query';

import {QueryClient} from '@tanstack/react-query';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** Nobody waits on the server for a second try. The browser makes it. */
const RETRIES = typeof window === 'undefined' ? 0 : 1;

/** What a reading knows of its tries, on the query and on what a hook returns. */
type Tries = Readonly<{data?: unknown; errorUpdateCount: number}>;

/**
 * Whether there is nothing to show because reading it failed. Unlike `isError`,
 * it stays so while the next try is under way, so that an error does not turn
 * back into a skeleton and then into the same error.
 */
export const hasFailed = ({data, errorUpdateCount}: Tries) =>
  data === undefined && errorUpdateCount > 0;

/**
 * What failed is asked for again, for as long as someone looks at it: after 15
 * seconds, then later and later. Something older that is still shown waits for
 * the next reason to read it.
 */
export const againAfterFailure = ({state}: Pick<Query, 'state'>) =>
  hasFailed(state)
    ? Math.min(15 * SECOND * 2 ** (state.errorUpdateCount - 1), 5 * MINUTE)
    : false;

/** One client per router, so server requests never share cached data. */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * SECOND,
        retry: RETRIES,
        refetchInterval: againAfterFailure,
        // Without a connection it fails, and the page says so. The other mode
        // would wait for the connection and show a skeleton until then.
        networkMode: 'always',
        refetchOnReconnect: true,
      },
      // Nothing is sent later on, when the visitor no longer expects it.
      mutations: {networkMode: 'always'},
      // The server has said that it failed, and the page says the same.
      hydrate: {queries: {retry: false}},
    },
  });
