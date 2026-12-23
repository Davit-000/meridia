import type {ConnectionState} from '@tensorpass/aiconnect';

import {answeringState} from '@tensorpass/aiconnect';

/**
 * The connection for a task that can take this many requests, or null when
 * nobody answers. Too few free answers count as nobody, so that no task runs out
 * of them in the middle. TensorPass says how many are left with the first one.
 */
export const connectionFor = (state: ConnectionState, requests: number) => {
  const left = state.status === 'noWallet' ? state.free?.left : undefined;
  return typeof left === 'number' && left < requests
    ? null
    : answeringState(state);
};
