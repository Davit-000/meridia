import type {Answerer} from '#/features/visitor-ai/utils/answerer';

import {answeringState} from '@tensorpass/aiconnect';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {answererOf} from '#/features/visitor-ai/utils/answerer';

/** Who would answer a question asked now, or undefined when nobody would. */
export const useAnswerer = (): Answerer | undefined => {
  const {state} = useAiConnect();
  return answeringState(state)
    ? answererOf({free: state.status === 'noWallet'})
    : undefined;
};
