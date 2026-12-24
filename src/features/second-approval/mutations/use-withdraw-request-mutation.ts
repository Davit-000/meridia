import type {QueryClient} from '@tanstack/react-query';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';

import {ownRequestQuery} from '#/features/second-approval/queries/use-own-request-query';
import {withdrawRequest} from '#/features/second-approval/server/approval-requests.functions';

/** Ends a request that still waits. One that is over stays as it ended. */
export const withdraw = async (queryClient: QueryClient, id: string) => {
  const {queryKey} = ownRequestQuery(id);
  await queryClient.cancelQueries({queryKey});
  queryClient.setQueryData(queryKey, await withdrawRequest({data: {id}}));
};

export const useWithdrawRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdraw(queryClient, id),
    onError: () =>
      toast.error(
        'The shop did not answer, so the request may still wait. Try again.',
      ),
  });
};
