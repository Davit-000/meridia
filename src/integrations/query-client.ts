import {QueryClient} from '@tanstack/react-query';

/** One client per router, so server requests never share cached data. */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {queries: {staleTime: 30_000}},
  });
