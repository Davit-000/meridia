import {useQuery} from '@tanstack/react-query';

import {shopTools} from '#/features/shop-tools/utils/shop-tools';

export const useServerToolsQuery = () =>
  useQuery({
    queryKey: ['server-tools'],
    queryFn: ({signal}) => shopTools.listTools({signal}),
    // The tools connect from the page, not while it renders on the server.
    enabled: typeof window !== 'undefined',
  });
