import {useAiConnect} from '@tensorpass/aiconnect-react';

import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {accountName} from '#/features/visitor-ai/utils/account-name';

/** The name of the visitor's own account, while it is what would answer. */
export const useOwnAccount = (): string | undefined => {
  const {state} = useAiConnect();
  const own = useAnswerer() === 'own';
  return own && state.status === 'connected'
    ? accountName(state.providerName)
    : undefined;
};
