import {useSyncExternalStore} from 'react';

import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';

const never = () => () => {};

/** Whether fixed rules answer here. The server and the first render say no. */
export const useIsScripted = () =>
  useSyncExternalStore(never, isScripted, () => false);
