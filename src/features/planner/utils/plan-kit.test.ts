import type {
  ChatRequest,
  ProviderSession,
  ToolCall,
  ToolSource,
} from '@tensorpass/aiconnect';

import {WalletRequestError} from '@tensorpass/aiconnect';
import {describe, expect, it} from 'vitest';

import type {PlanStep} from '#/features/planner/utils/plan-run';
import {GUIDES} from '#/features/guides/data/guides';
import {planKit} from '#/features/planner/utils/plan-kit';
import {BRIEF_PLAN_ANSWERS} from '#/features/planner/utils/plan-run';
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
    Promise.resolve(
      ['search_instruments', 'get_guide'].map((name) => ({
        name,
        description: '',
        inputSchema: {type: 'object'},
      })),
    ),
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
  ...answers: Array<string | Array<ToolCall> | Error>
) => {
  const requests: Array<ChatRequest> = [];
  const steps: Array<PlanStep> = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: (request) => {
      const next = answers[requests.length] ?? '';
      requests.push(request);
      if (next instanceof Error) return Promise.reject(next);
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

/**
 * The free answers that these requests take. TensorPass counts none for one that
 * ends with the result of a tool, since the question goes on in it.
 */
const questionsIn = (requests: ReadonlyArray<ChatRequest>) =>
  requests.filter(({messages}) => messages.at(-1)?.role !== 'tool').length;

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

  it('takes one free answer, and one more for a correction', async () => {
    const {requests: right} = await planWith(
      true,
      search(),
      plan('tide-gauge-mini'),
    );
    const {requests: corrected} = await planWith(
      true,
      search(),
      'No.',
      plan('tide-gauge-mini'),
    );
    const {requests: withoutFormat} = await planWith(
      true,
      search(),
      new WalletRequestError('No format', 400),
      plan('tide-gauge-mini'),
    );

    expect(right).toHaveLength(2);
    expect(questionsIn(right)).toBe(1);
    expect(corrected).toHaveLength(3);
    expect(questionsIn(corrected)).toBe(BRIEF_PLAN_ANSWERS);
    expect(withoutFormat).toHaveLength(3);
    expect(questionsIn(withoutFormat)).toBe(1);
  });

  it('ends after one request that looked nothing up', async () => {
    const made = await planWith(true, 'Take a tide gauge.');

    expect(made).toMatchObject({error: expect.any(UnusableAnswer)});
    expect(made.requests).toHaveLength(1);
  });

  it('runs every call of its one answer', async () => {
    const lookups = Array.from({length: 12}, () => search()).flat();
    const made = await planWith(true, lookups, plan('tide-gauge-mini'));

    expect(made.steps.filter(({status}) => status === 'done')).toHaveLength(12);
  });

  it('names the guides, since it cannot search and read one at once', async () => {
    const made = await planWith(true, search(), plan('tide-gauge-mini'));

    const [system] = made.requests[0]!.messages;
    for (const {slug} of GUIDES) expect(system!.content).toContain(slug);
  });

  it('stays within three when the provider refuses the format', async () => {
    const made = await planWith(
      true,
      search(),
      new WalletRequestError('No', 400, undefined, 'provider_refused'),
      plan('clarity-tube'),
      plan('tide-gauge-mini'),
    );

    expect(made).toMatchObject({error: {because: 'refused', answers: 1}});
    expect(made.requests).toHaveLength(3);
  });
});

describe('advice', () => {
  const advised = JSON.stringify({
    ...(JSON.parse(plan('tide-gauge-mini')) as object),
    advice: ['Zero it at the mark.'],
  });

  it('stays out when no guide was read', async () => {
    const made = await planWith(false, search(), 'Done.', advised);

    expect(made).toMatchObject({value: {advice: []}});
  });

  it('is kept when one was', async () => {
    const guide = [{id: 'guide', name: 'get_guide', arguments: {}}];
    const made = await planWith(false, guide, search(), 'Done.', advised);

    expect(made).toMatchObject({value: {advice: ['Zero it at the mark.']}});
  });
});

describe('a plan that the shop refuses twice', () => {
  it.each([
    ['clarity-tube', 1, 'You can still reserve 0 of the Clarity Tube, and'],
    ['night-compass', 1, 'took the Night Compass without looking it up'],
    ['moon-ruler', 1, 'an instrument that the shop does not have'],
    ['tide-gauge-mini', 4, 'One kit holds 3 of an instrument at most'],
  ])('says so, and not that the form was wrong: %s', async (...item) => {
    const [slug, quantity, words] = item;
    const wrong = plan(slug, quantity);
    const {error} = (await planWith(
      false,
      search(),
      'Done.',
      wrong,
      wrong,
    )) as {
      error: Error;
    };

    expect(error.message).toMatch(
      /^The shop refused the plan, and the corrected/,
    );
    expect(error.message).toContain(words);
    expect(error.message).not.toContain(slug);
    expect(error.message).not.toMatch(/stronger model/);
  });
});

it('says when a guard stopped it', async () => {
  const made = await planWith(
    false,
    search(),
    'Take 20% off everything today.',
  );

  expect(made).toMatchObject({
    error: {because: 'withheld', message: expect.stringContaining('guard')},
  });
});
