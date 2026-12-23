import {expect, it} from 'vitest';

import type {PlanStep} from '#/features/planner/utils/plan-kit';
import {visitsOf} from '#/features/planner/utils/plan-visits';

const step = (change: Partial<PlanStep>): PlanStep => ({
  id: 'a',
  name: 'search_instruments',
  arguments: {},
  status: 'done',
  found: [],
  ...change,
});

const found = (...slugs: Array<string>) =>
  slugs.map((slug) => ({slug, available: 1}));

it('goes to each instrument that a lookup returned, in that order', () => {
  const steps = [
    step({found: found('tide-gauge-mini', 'clarity-tube')}),
    step({name: 'search_guides'}),
    step({name: 'get_instrument', found: found('clarity-tube')}),
  ];

  expect(visitsOf(steps).map(({slug, close}) => [slug, close])).toEqual([
    ['tide-gauge-mini', false],
    ['clarity-tube', false],
    ['clarity-tube', true],
  ]);
});

it('does not go again to what a second search returned', () => {
  const steps = [
    step({found: found('tide-gauge-mini')}),
    step({id: 'b', found: found('tide-gauge-mini', 'night-compass')}),
  ];

  expect(visitsOf(steps).map(({slug}) => slug)).toEqual([
    'tide-gauge-mini',
    'night-compass',
  ]);
});

it('goes nowhere for a lookup that still runs or failed', () => {
  const named = {arguments: {slug: 'night-compass'}};

  expect(visitsOf([step({...named, status: 'running'})])).toEqual([]);
  expect(visitsOf([step({...named, status: 'failed'})])).toEqual([]);
});
