import type {Tokens} from '#/features/visitor-ai/data/model-prices';

import {MODEL_PRICES} from '#/features/visitor-ai/data/model-prices';

/** How many answers a site is thought to give. */
export const AT_SCALE = 100_000;

/** What so many answers with these tokens cost a site that pays for them. */
export const costAtScale = ({input, output}: Tokens) =>
  MODEL_PRICES.map(({model, usdPerMillion}) => ({
    model,
    costUsd:
      ((input * usdPerMillion.input + output * usdPerMillion.output) /
        1_000_000) *
      AT_SCALE,
  }));

const inDollars = (digits: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const [whole, cents] = [inDollars(0), inDollars(2)];

/** Whole dollars, and cents where they matter. */
export const formatCost = (usd: number) =>
  (usd < 10 ? cents : whole).format(usd);
