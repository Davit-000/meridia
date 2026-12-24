import type {PlanAccess} from '@tensorpass/aiconnect';

import {useQuery} from '@tanstack/react-query';

/**
 * The plans of TensorPass and whether this account has one. It is read again
 * when the visitor comes back, since they pay in another tab.
 */
export const usePlansQuery = (access: PlanAccess | null) =>
  useQuery({
    queryKey: ['tensorpass-plans'],
    queryFn: () => access!.subscription(),
    enabled: access !== null,
    // Another account can have signed in since.
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    retry: false,
  });
