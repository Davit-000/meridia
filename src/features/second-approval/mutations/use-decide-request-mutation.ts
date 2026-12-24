import {useMutation, useQueryClient} from '@tanstack/react-query';

import {sharedRequestQuery} from '#/features/second-approval/queries/use-shared-request-query';
import {decideRequest} from '#/features/second-approval/server/approval-requests.functions';

/** The second person's answer. Sent again after a lost one, it counts once. */
export const useDecideRequestMutation = (secret: string) => {
  const queryClient = useQueryClient();
  const {queryKey} = sharedRequestQuery(secret);

  return useMutation({
    mutationFn: async (decision: 'approve' | 'refuse') => {
      await queryClient.cancelQueries({queryKey});
      return decideRequest({data: {secret, decision}});
    },
    onSuccess: (request) => queryClient.setQueryData(queryKey, request),
  });
};
