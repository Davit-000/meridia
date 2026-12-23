import type {Tokens} from '#/features/visitor-ai/data/model-prices';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';
import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

import {accountName} from '#/features/visitor-ai/utils/account-name';
import {modelUse} from '#/integrations/ai-connect/trace';

export type Bill = Readonly<{
  /** Who paid. The shop holds no key, so it is never the shop. */
  payer: string;
  /** What holds the key, at the start of a sentence. */
  account: string;
  requests: number;
  /** Missing when the account did not report them for every request. */
  tokens?: Tokens;
}>;

type Run = Readonly<{
  answerer: Answerer;
  /** Missing where nobody was asked. */
  by?: AnsweredBy;
  requests: ReadonlyArray<ModelRequest>;
}>;

/** "Claude account", or what to call it when the page knows no name. */
const accountOf = (by: AnsweredBy) => {
  const name = accountName(by.name);
  if (!name) return undefined;
  return /\baccount$/i.test(name) ? name : `${name} account`;
};

const partiesOf = (answerer: Answerer, by: AnsweredBy) => {
  if (answerer === 'free') {
    return {
      payer: 'Covered by TensorPass, as free answers',
      account: 'TensorPass',
    };
  }
  const account = accountOf(by);
  return {
    // An account at TensorPass can have free answers of its own, and nobody
    // says which it was.
    payer: `${by.counted ? 'Covered' : 'Paid'} by your ${account ?? 'own AI account'}`,
    account: `Your ${account ?? 'AI account'}`,
  };
};

/** What a finished run took and who paid, or null when no model ran for it. */
export const billOf = ({answerer, by, requests}: Run): Bill | null =>
  answerer === 'scripted' || !by || requests.length === 0
    ? null
    : {...partiesOf(answerer, by), ...modelUse(requests)};
