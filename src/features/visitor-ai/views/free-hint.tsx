import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Text} from '#/components/common/text';
import {freeHint} from '#/features/visitor-ai/utils/free-offer';

type FreeHintProps = Readonly<{
  /** The most free answers that the button beside it can take. */
  answers: number;
}>;

/** Beside a button: how many free answers this visitor can have right now. */
export const FreeHint: FC<FreeHintProps> = ({answers}) => {
  const {state} = useAiConnect();
  const hint =
    state.status === 'noWallet' ? freeHint(state.free, answers) : null;

  return hint ? <Text variant="small">{hint}</Text> : null;
};
