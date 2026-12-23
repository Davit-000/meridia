import {expect, it} from 'vitest';

import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-run';
import {findingsOf} from '#/features/planner/utils/plan-findings';

const step = (change: Partial<PlanStep>): PlanStep => ({
  id: 'a',
  name: 'search_instruments',
  arguments: {},
  status: 'done',
  found: [],
  ...change,
});

const search = step({
  found: [
    {slug: 'tide-gauge-mini', available: 5},
    {slug: 'stream-thermometer', available: 21},
    {slug: 'summit-anemometer', available: 7},
    {slug: 'canopy-hygrometer', available: 0},
  ],
});

const plan = (change: Partial<KitPlan> = {}): KitPlan => ({
  title: 'Tide kit',
  items: [{slug: 'tide-gauge-mini', quantity: 1, reason: 'Reads the tide.'}],
  advice: [],
  gaps: [],
  ...change,
});

const trip = {place: 'aragats' as const, description: 'Tide pools', days: 2};

const reasonFor = (slug: string, ...given: Parameters<typeof findingsOf>) =>
  findingsOf(...given).find((finding) => finding.slug === slug);

it('shows an instrument as looked at once a result holds it', () => {
  const reading = step({
    id: 'b',
    name: 'get_instrument',
    arguments: {slug: 'night-compass'},
    status: 'running',
  });

  expect(findingsOf([search, reading], trip)).toEqual([
    {slug: 'tide-gauge-mini', state: 'seen'},
    {slug: 'stream-thermometer', state: 'seen'},
    {slug: 'summit-anemometer', state: 'seen'},
    {slug: 'canopy-hygrometer', state: 'seen'},
    {slug: 'night-compass', state: 'looking'},
  ]);
});

it('leaves out an instrument that only a failed lookup named', () => {
  const failed = step({arguments: {slug: 'telescope'}, status: 'failed'});

  expect(findingsOf([failed], trip)).toEqual([]);
});

it('tells the kit from what stayed behind', () => {
  const states = findingsOf([search], trip, plan()).map(({state}) => state);

  expect(states).toEqual(['chosen', 'passed', 'passed', 'passed']);
});

it('gives the reason of the AI, and says whose it is', () => {
  const passedOver = [{slug: 'stream-thermometer', reason: 'Not asked for.'}];

  expect(
    reasonFor('stream-thermometer', [search], trip, plan({passedOver})),
  ).toMatchObject({reason: 'Not asked for.', by: 'ai'});
});

it.each([
  ['canopy-hygrometer', {}, 'Out of stock.'],
  [
    'summit-anemometer',
    {budgetUsd: 300},
    'With it the kit would cost $310, over your $300.',
  ],
  [
    'summit-anemometer',
    {maxWeightGrams: 200},
    'With it the kit would weigh 206 g, over your 200 g.',
  ],
])('checks for itself why %s stays behind', (slug, limits, reason) => {
  expect(reasonFor(slug, [search], {...trip, ...limits}, plan())).toMatchObject(
    {reason, by: 'shop'},
  );
});

it('puts what the conditions rule out before everything else', () => {
  const tooCold = () => ({fits: false, text: 'It works from 0 °C.'});

  expect(
    reasonFor('summit-anemometer', [search], trip, plan(), tooCold),
  ).toMatchObject({reason: 'It works from 0 °C.', by: 'shop'});
});

it('gives no reason where nobody has one', () => {
  expect(reasonFor('stream-thermometer', [search], trip, plan())).toEqual({
    slug: 'stream-thermometer',
    state: 'passed',
  });
});
