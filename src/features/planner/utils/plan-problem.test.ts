import {expect, it} from 'vitest';

import type {KitItem} from '#/features/reservations/utils/kit';
import {planProblem} from '#/features/planner/utils/plan-problem';

const STOCK = {'tide-gauge-mini': 1, 'stream-thermometer': 5};

const plan = (...items: Array<[string, number]>) => ({
  items: items.map(([slug, quantity]): KitItem & {reason: string} => ({
    slug,
    quantity,
    reason: 'It fits.',
  })),
});

it('accepts a plan the shop can fulfil', () => {
  const kit = plan(['tide-gauge-mini', 1]);

  expect(planProblem(kit, STOCK, {budgetUsd: 180})).toBeNull();
});

it.each([
  ['an instrument no search returned', ['night-compass', 1], 'not returned'],
  ['more than there is', ['tide-gauge-mini', 2], 'has 1 in stock'],
  ['a kit over the budget', ['stream-thermometer', 2], '$110, over'],
  ['a kit over the weight', ['stream-thermometer', 1], '38 g, over'],
] as const)('refuses %s', (_name, item, words) => {
  const limits = {budgetUsd: 100, maxWeightGrams: 30};

  expect(planProblem(plan([...item]), STOCK, limits)).toContain(words);
});
