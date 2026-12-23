import type {
  ChatRequest,
  ProviderSession,
  ToolCall,
  ToolSource,
} from '@tensorpass/aiconnect';

import {describe, expect, it} from 'vitest';

import type {PlanStep} from '#/features/planner/utils/plan-run';
import {planKit} from '#/features/planner/utils/plan-kit';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

const TRIP = {
  place: 'aragats' as const,
  description: 'Tide pools on a coast',
  days: 2,
  budgetUsd: 200,
};

const facts = (slug: string, available: number) => ({
  slug,
  name: slug,
  url: `/instruments/${slug}`,
  category: 'marine',
  environments: ['coast'],
  summary: '',
  priceUsd: 1,
  weightGrams: 1,
  batteryHours: 0,
  ipRating: 'IP68',
  operatingC: [0, 1],
  measures: '',
  available,
});

/** A shop whose search finds the same two instruments every time. */
const shop: ToolSource = {
  listTools: () =>
    Promise.resolve([
      {
        name: 'search_instruments',
        description: '',
        inputSchema: {type: 'object'},
      },
    ]),
  callTool: () =>
    Promise.resolve(
      JSON.stringify({
        instruments: [facts('tide-gauge-mini', 5), facts('clarity-tube', 0)],
        matches: 2,
      }),
    ),
};

const plan = (slug: string, quantity = 1) =>
  JSON.stringify({
    title: 'Tide kit',
    items: slug ? [{slug, quantity, reason: 'It reads the tide.'}] : [],
    advice: [],
    gaps: [],
  });

let calls = 0;
const search = (): Array<ToolCall> => [
  {id: `call-${++calls}`, name: 'search_instruments', arguments: {}},
];

/** Plans with a model that gives these answers in turn. */
const planWith = async (
  how: boolean | Pick<Parameters<typeof planKit>[0], 'checkFit'>,
  ...answers: Array<string | Array<ToolCall>>
) => {
  const requests: Array<ChatRequest> = [];
  const steps: Array<PlanStep> = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: (request) => {
      const next = answers[requests.length] ?? '';
      requests.push(request);
      const asks = typeof next !== 'string';
      return Promise.resolve({
        message: {
          role: 'assistant',
          content: asks ? '' : next,
          ...(asks && {toolCalls: next}),
        },
        finishReason: asks ? 'toolCalls' : 'stop',
        model: 'test',
      });
    },
  };
  const made = planKit({
    session,
    trip: TRIP,
    ...(typeof how === 'boolean' ? {brief: how} : {brief: false, ...how}),
    tools: shop,
    signal: new AbortController().signal,
    onStep: (step) => steps.push(step),
  });
  const outcome = await made.then(
    (value) => ({value}),
    (error: unknown) => ({error}),
  );
  return {...outcome, requests, steps};
};

it('reports what each lookup found, with the free units', async () => {
  const {steps} = await planWith(
    false,
    search(),
    'Done.',
    plan('tide-gauge-mini'),
  );

  expect(steps.map(({status}) => status)).toEqual(['running', 'done']);
  expect(steps.at(-1)?.found).toEqual([
    {slug: 'tide-gauge-mini', available: 5},
    {slug: 'clarity-tube', available: 0},
  ]);
});

it('takes an empty kit as an answer', async () => {
  const made = await planWith(false, search(), 'Nothing fits.', plan(''));

  expect(made).toMatchObject({value: {items: []}});
});

it('sends back a pick that the conditions rule out', async () => {
  const made = await planWith(
    false,
    search(),
    'Done.',
    plan('tide-gauge-mini'),
    plan(''),
  );
  expect(made.requests).toHaveLength(3);

  const checked = await planWith(
    {checkFit: () => ({fits: false, text: 'There is no tide on this trip.'})},
    search(),
    'Done.',
    plan('tide-gauge-mini'),
    plan(''),
  );
  expect(checked).toMatchObject({value: {items: []}});
  expect(checked.requests[3]?.messages.at(-1)?.content).toContain(
    'There is no tide on this trip.',
  );
});

it('takes nine requests at most on an account of the visitor’s own', async () => {
  const made = await planWith(
    false,
    ...Array.from({length: 6}, search),
    'Done.',
    plan('clarity-tube'),
    plan('night-compass'),
    plan('tide-gauge-mini'),
  );

  expect(made).toMatchObject({error: expect.any(UnusableAnswer)});
  expect(made.requests).toHaveLength(9);
  // The seventh offers no tools, so a model cannot look up any longer.
  expect(made.requests.map(({tools}) => Boolean(tools))).toEqual([
    ...Array<boolean>(6).fill(true),
    ...Array<boolean>(3).fill(false),
  ]);
});

describe('a brief plan', () => {
  it('takes two requests, the second of which is the plan', async () => {
    const made = await planWith(true, search(), plan('tide-gauge-mini'));

    expect(made).toMatchObject({value: {title: 'Tide kit'}});
    expect(made.requests).toHaveLength(2);
    expect(made.requests[1]?.options?.responseFormat).toMatchObject({
      name: 'kit_plan',
    });
  });

  it('never takes more than three, however wrong the answers', async () => {
    const made = await planWith(
      true,
      search(),
      plan('clarity-tube'),
      plan('night-compass'),
      plan('tide-gauge-mini'),
    );

    expect(made).toMatchObject({error: expect.any(UnusableAnswer)});
    expect(made.requests).toHaveLength(3);
    expect(made.requests[2]?.messages.at(-1)?.content).toContain(
      'clarity-tube has 0 in stock',
    );
  });

  it('ends after one request that looked nothing up', async () => {
    const made = await planWith(true, 'Take a tide gauge.');

    expect(made).toMatchObject({error: expect.any(UnusableAnswer)});
    expect(made.requests).toHaveLength(1);
  });
});
