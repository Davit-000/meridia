import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';
import {accountName} from '#/features/visitor-ai/utils/account-name';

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
}>;

export const ANSWERER_WORDS: Record<Answerer, Words> = {
  own: {
    subject: 'Your AI',
    requests: ['model request', 'model requests'],
  },
  free: {
    subject: 'The free AI',
    requests: ['model request', 'model requests'],
  },
  scripted: {
    subject: 'The script',
    requests: ['request to the script', 'requests to the script'],
  },
};

/** Who answered one run. The name is missing where no account did. */
export type Answered = Readonly<{
  answerer: Answerer;
  by?: Pick<AnsweredBy, 'name'>;
}>;

/** Starts a sentence about who answered, by its own name: "Your Claude". */
export const subjectOf = ({answerer, by}: Answered) => {
  const name = answerer === 'own' && by && accountName(by.name);
  return name ? `Your ${name}` : ANSWERER_WORDS[answerer].subject;
};

/** Requests in words: "1 model request". */
export const requestsInWords = (count: number, answerer: Answerer) =>
  `${count} ${ANSWERER_WORDS[answerer].requests[count === 1 ? 0 : 1]}`;
