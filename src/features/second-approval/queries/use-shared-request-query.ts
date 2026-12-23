import {queryOptions, useQuery} from '@tanstack/react-query';

import {openRequest} from '#/features/second-approval/server/approval-requests.functions';

/** Often enough to notice that the visitor withdrew it. */
const LOOK_MS = 4000;

export const sharedRequestQuery = (secret: string) =>
  queryOptions({
    queryKey: ['shared-request', secret],
    queryFn: () => openRequest({data: {secret}}),
    staleTime: 0,
    refetchInterval: ({state: {data}}) =>
      data?.state === 'waiting' ? LOOK_MS : false,
  });

export type SharedRequest = Awaited<ReturnType<typeof openRequest>>;

/** What someone with the link sees. Without a link there is nothing to read. */
export const useSharedRequestQuery = (secret: string | undefined) =>
  useQuery({...sharedRequestQuery(secret ?? ''), enabled: Boolean(secret)});
