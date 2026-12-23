import type {
  ChatRequest,
  ChatResponse,
  ProviderSession,
  ToolSource,
} from '@tensorpass/aiconnect';

import {WalletRequestError} from '@tensorpass/aiconnect';
import {describe, expect, it} from 'vitest';

import {findFilters} from '#/features/catalog/utils/find-filters';
import {packWithAi} from '#/features/duel/utils/pack-with-ai';
import {planKit} from '#/features/planner/utils/plan-kit';

/**
 * What models send back, run through all that asks one for JSON. These are fakes
 * in the forms that providers document or that models are known for. No real
 * model wrote them.
 */

const LONG = `${'It reads the wind on the ridge, and that decides the route. '.repeat(6)}`;

type Fake = Readonly<Partial<ChatResponse> & {text: string}> | Error;

const lookup: Fake = {
  text: '',
  finishReason: 'toolCalls',
  message: {
    role: 'assistant',
    content: '',
    toolCalls: [{id: 'one', name: 'search_instruments', arguments: {}}],
  },
};

/** A session that gives these answers in turn, and the last one again. */
const giving = (...answers: Array<Fake>) => {
  const requests: Array<ChatRequest> = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: async (request) => {
      const next = answers[Math.min(requests.length, answers.length - 1)]!;
      requests.push(request);
      if (next instanceof Error) throw next;
      const {text, ...more} = next;
      return {
        message: {role: 'assistant', content: text},
        finishReason: 'stop',
        model: 'test',
        ...more,
      };
    },
  };
  return {session, requests};
};

const shop: ToolSource = {
  listTools: async () => [
    {
      name: 'search_instruments',
      description: '',
      inputSchema: {type: 'object'},
    },
  ],
  callTool: async () =>
    JSON.stringify({
      instruments: [
        {
          slug: 'summit-anemometer',
          name: 'Summit Anemometer',
          url: '',
          category: 'weather',
          environments: ['alpine'],
          summary: '',
          priceUsd: 1,
          weightGrams: 1,
          batteryHours: 0,
          ipRating: '',
          operatingC: [0, 1],
          measures: '',
          available: 5,
        },
      ],
      matches: 1,
    }),
};

const signal = new AbortController().signal;

const SLUG = 'summit-anemometer';

/** Each asks the same way, and is told what the model answers. */
const FEATURES = {
  game: {
    answer: {items: [{slug: SLUG, reason: 'Wind.'}]},
    long: {items: [{slug: SLUG, reason: LONG}]},
    before: [],
    run: (session: ProviderSession) =>
      packWithAi({
        session,
        signal,
        place: 'aragats',
        nightIsKnown: false,
        onRequest: () => {},
      }),
    result: {items: [{slug: SLUG}]},
  },
  planner: {
    answer: {
      title: 'Wind',
      items: [{slug: SLUG, quantity: 1, reason: 'Wind.'}],
      advice: [],
      gaps: [],
    },
    long: {
      title: LONG,
      items: [{slug: SLUG, quantity: 1, reason: LONG}],
      advice: [LONG, LONG, LONG, LONG, LONG],
      gaps: ['a', 'b', 'c', 'd'],
    },
    before: [lookup, {text: 'That is all.'}],
    run: (session: ProviderSession) => plan(session, false),
    result: {items: [{slug: SLUG, quantity: 1}]},
  },
  'brief planner': {
    answer: {
      title: 'Wind',
      items: [{slug: SLUG, quantity: 1, reason: 'Wind.'}],
    },
    long: {
      title: LONG,
      items: [{slug: SLUG, quantity: 1, reason: LONG}],
    },
    before: [lookup],
    run: (session: ProviderSession) => plan(session, true),
    result: {items: [{slug: SLUG, quantity: 1}]},
  },
  finder: {
    answer: {query: 'wind', environment: 'alpine'},
    // It has no text that only explains something.
    long: {query: 'wind', environment: 'alpine'},
    before: [],
    run: (session: ProviderSession) =>
      findFilters(session, 'Wind on a ridge', signal),
    result: {query: 'wind', environment: 'alpine'},
  },
} as const;

const plan = (session: ProviderSession, brief: boolean) =>
  planKit({
    session,
    signal,
    brief,
    trip: {place: 'aragats', description: 'Wind on the summit', days: 1},
    tools: shop,
    onStep: () => {},
  });

type Feature = (typeof FEATURES)[keyof typeof FEATURES];

const text = (value: unknown) => JSON.stringify(value);

/** How each can be answered, and how many requests more than a plain one. */
const USABLE: ReadonlyArray<
  [name: string, answers: (feature: Feature) => Array<Fake>, more: number]
> = [
  ['plain', ({answer}) => [{text: text(answer)}], 0],
  ['fenced', ({answer}) => [{text: `\`\`\`json\n${text(answer)}\n\`\`\``}], 0],
  [
    'with words around it',
    ({answer}) => [{text: `Here you are:\n${text(answer)}\nGood luck!`}],
    0,
  ],
  [
    'after its thoughts',
    ({answer}) => [{text: `<think>{"items"? Hm.</think>${text(answer)}`}],
    0,
  ],
  [
    'with fields nobody asked for',
    ({answer}) => [{text: text({...answer, totalUsd: 1, confidence: 'high'})}],
    0,
  ],
  [
    'with null for what is missing',
    ({answer}) => [{text: text({...answer, passedOver: null, category: null})}],
    0,
  ],
  ['longer than allowed', ({long}) => [{text: text(long)}], 0],
  [
    'cut off at first',
    ({answer}) => [
      {text: text(answer).slice(0, -4), finishReason: 'length'},
      {text: text(answer)},
    ],
    1,
  ],
  ['empty at first', ({answer}) => [{text: ''}, {text: text(answer)}], 1],
  [
    'only once the format is left out',
    ({answer}) => [
      new WalletRequestError(
        "output_config.format.schema: For 'array' type, property 'maxItems' is not supported",
        400,
        undefined,
        'provider_refused',
      ),
      {text: text(answer)},
    ],
    1,
  ],
];

const UNUSABLE: ReadonlyArray<[name: string, answer: Fake, words: string]> = [
  ['prose', {text: 'I would take the anemometer.'}, 'could not read'],
  ['nothing', {text: ''}, 'empty answer'],
  [
    'thoughts that filled the room',
    {text: '', finishReason: 'length'},
    'cut off',
  ],
  ['half an answer', {text: '{"items": [{', finishReason: 'length'}, 'cut off'],
  [
    'a refusal',
    {text: '', finishReason: 'contentFilter'},
    'held the answer back',
  ],
];

describe.each(Object.entries(FEATURES))('the %s', (_feature, feature) => {
  const {before, run, result} = feature;

  it.each(USABLE)('reads an answer %s', async (_name, answers, more) => {
    const {session, requests} = giving(...before, ...answers(feature));

    await expect(run(session)).resolves.toMatchObject(result);
    expect(requests).toHaveLength(before.length + 1 + more);
  });

  it.each(UNUSABLE)('says why it cannot use %s', async (_name, fake, words) => {
    const {session} = giving(...before, fake);

    await expect(run(session)).rejects.toThrow(words);
  });

  it('puts the shape into the words as well', async () => {
    const {session, requests} = giving(...before, {text: text(feature.answer)});
    await run(session);

    const {messages, options} = requests.at(-1)!;
    expect(options?.responseFormat?.schema).toBeDefined();
    expect(messages.map(({content}) => content).join('\n')).toContain(
      text(options?.responseFormat?.schema),
    );
  });

  // https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules
  it('sends no schema that Claude refuses', async () => {
    const {session, requests} = giving(...before, {text: text(feature.answer)});
    await run(session);

    const schema = requests.at(-1)?.options?.responseFormat?.schema;
    const objects: Array<Record<string, unknown>> = [];
    const keywords = new Set<string>();
    const walk = (node: Record<string, unknown>) => {
      if (node.type === 'object') objects.push(node);
      Object.keys(node).forEach((key) => keywords.add(key));
      Object.values(node.properties ?? {}).forEach(walk);
      if (node.items) walk(node.items as Record<string, unknown>);
    };
    walk(schema!);

    expect(
      objects.every(({additionalProperties}) => additionalProperties === false),
    ).toBe(true);
    const taken = 'type description enum properties required items';
    expect(
      [...keywords].filter(
        (key) => ![...taken.split(' '), 'additionalProperties'].includes(key),
      ),
    ).toEqual([]);
  });
});
