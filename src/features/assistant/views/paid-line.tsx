import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {FC} from 'react';

import {Text} from '#/components/common/text';

const WORDS: Record<Answerer, string> = {
  own: 'Answered by your account. Meridian paid $0.',
  free: 'Answered by a free model, covered by TensorPass. Meridian paid $0.',
  scripted: 'Answered by fixed rules and not by an AI. Nobody paid.',
};

type PaidLineProps = Readonly<{answerer: Answerer}>;

/** Who paid for the answer above it. */
export const PaidLine: FC<PaidLineProps> = ({answerer}) => (
  <Text variant="small">{WORDS[answerer]}</Text>
);
