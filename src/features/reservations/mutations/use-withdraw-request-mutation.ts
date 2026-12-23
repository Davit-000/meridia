import type {QueryClient} from '@tanstack/react-query';

import {useMutation, useQueryClient} from '@tanstack/react-query';

import {ownRequestQuery} from '#/features/reservations/queries/use-own-request-query';
import {withdrawRequest} from '#/features/reservations/server/second-approval';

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
  });
};
