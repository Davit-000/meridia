import {expect, it} from 'vitest';

import {STUDY_ANSWER} from '#/features/visitor-ai/data/model-prices';
import {
  costAtScale,
  formatCost,
} from '#/features/visitor-ai/utils/cost-at-scale';

const costs = (input: number, output: number) =>
  Object.fromEntries(
    costAtScale({input, output}).map(({model, costUsd}) => [
      model,
      formatCost(costUsd),
    ]),
  );

it('agrees with the study on its own example', () => {
  // The study gives these for a million answers: $599.50, $11,990, $23,980.
  expect(costs(STUDY_ANSWER.input, STUDY_ANSWER.output)).toEqual({
    'Claude Haiku 5.5': '$60',
    'Claude Sonnet 5.5': '$1,199',
    'Claude Opus 5.5': '$2,398',
    'gpt-6.1-sol': '$1,199',
  });
});

it('counts what goes in and what comes out at their own prices', () => {
  expect(costs(1000, 0)).toMatchObject({'Claude Opus 5.5': '$400'});
  expect(costs(0, 1000)).toMatchObject({'Claude Opus 5.5': '$2,000'});
  expect(costs(900, 60)).toMatchObject({
    'Claude Haiku 5.5': '$12',
    'Claude Sonnet 5.5': '$240',
  });
});

it('never rounds a small cost down to nothing', () => {
  expect(costs(1, 1)).toMatchObject({
    'Claude Haiku 5.5': '$0.06',
    'Claude Sonnet 5.5': '$1.20',
  });
});
