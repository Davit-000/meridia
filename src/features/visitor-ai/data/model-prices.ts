/** Where the prices and the example come from. */
export const COST_STUDY_URL =
  'https://tensorpass.app/blog/studies/costs/cost-of-one-ai-answer';

/** The day on which the study read the prices from the providers' pages. */
export const PRICES_READ_ON = '2026-11-12';

/** Tokens that went into a model, and tokens that came out. */
export type Tokens = Readonly<{input: number; output: number}>;

type ModelPrice = Readonly<{
  model: string;
  /** The list price in dollars for a million tokens, without any discount. */
  usdPerMillion: Tokens;
}>;

/** A small choice from the study. Nobody knows here which model answered. */
export const MODEL_PRICES: ReadonlyArray<ModelPrice> = [
  {model: 'Claude Haiku 5.5', usdPerMillion: {input: 0.1, output: 0.5}},
  {model: 'Claude Sonnet 5.5', usdPerMillion: {input: 2, output: 10}},
  {model: 'Claude Opus 5.5', usdPerMillion: {input: 4, output: 20}},
  {model: 'gpt-6.1-sol', usdPerMillion: {input: 2, output: 10}},
];

/**
 * What an answer from a site's documents takes on average in the study, which
 * has it from a benchmark for answering questions.
 */
export const STUDY_ANSWER: Tokens = {input: 3865, output: 426};
