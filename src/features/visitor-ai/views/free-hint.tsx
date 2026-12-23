import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Text} from '#/components/common/text';
import {freeHint} from '#/features/visitor-ai/utils/free-offer';

type FreeHintProps = Readonly<{
  /** The most requests that the button beside it can take. */
  requests: number;
}>;

/** Beside a button: how many free answers this visitor can have right now. */
export const FreeHint: FC<FreeHintProps> = ({requests}) => {
  const {state} = useAiConnect();
  const hint =
    state.status === 'noWallet' ? freeHint(state.free, requests) : null;

  return hint ? <Text variant="small">{hint}</Text> : null;
};
