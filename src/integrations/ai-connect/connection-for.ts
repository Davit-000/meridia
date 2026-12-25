import type {ConnectionState} from '@tensorpass/aiconnect';

import {answeringState} from '@tensorpass/aiconnect';

/**
 * The connection for a task that can take this many free answers, or null when
 * nobody answers. Too few of them count as nobody, so that no task runs out in
 * the middle. TensorPass says how many are left with the first one.
 */
export const connectionFor = (state: ConnectionState, answers: number) => {
  const left = state.status === 'noWallet' ? state.free?.left : undefined;
  return typeof left === 'number' && left < answers
    ? null
    : answeringState(state);
};
