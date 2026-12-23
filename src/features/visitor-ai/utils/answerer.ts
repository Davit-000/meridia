import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';

/** Who answers the visitor: their own account, TensorPass or fixed rules. */
export type Answerer = 'own' | 'free' | 'scripted';

export const answererOf = ({free}: Pick<AnsweredBy, 'free'>): Answerer => {
  if (isScripted()) return 'scripted';
  return free ? 'free' : 'own';
};

type Words = Readonly<{
  /** Starts a sentence about what it does. */
  subject: string;
  /** The name of its requests: of one, and of several. */
  requests: readonly [string, string];
  /** Who paid. The shop holds no key, so it is never the shop. */
  cost: string;
}>;

export const ANSWERER_WORDS: Record<Answerer, Words> = {
  own: {
    subject: 'Your AI',
    requests: ['model request', 'model requests'],
    cost: 'It ran on your account and cost the shop $0.',
  },
  free: {
    subject: 'The free AI',
    requests: ['model request', 'model requests'],
    cost: 'TensorPass gave these answers for free. They cost the shop $0.',
  },
  scripted: {
    subject: 'The script',
    requests: ['request to the script', 'requests to the script'],
    cost: 'Fixed rules answered. No model ran, so there was nothing to pay.',
  },
};
