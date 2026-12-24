import type {
  ChatRequest,
  ChatResponse,
  ProviderSession,
  WalletFailureCode,
} from '@tensorpass/aiconnect';

import {WalletRequestError} from '@tensorpass/aiconnect';
import {describe, expect, it} from 'vitest';
import {z} from 'zod';

import {askForStructured} from '#/integrations/ai-connect/structured-answer';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

const schema = z.object({size: z.number(), note: z.string().optional()});

type Given = string | Error | Readonly<Partial<ChatResponse> & {text: string}>;

/** A session that gives these answers in turn and keeps what it was asked. */
const answering = (...answers: Array<Given>) => {
  const requests: Array<ChatRequest> = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: async (request) => {
      const next = answers[requests.length] ?? '';
      requests.push(request);
      if (next instanceof Error) throw next;
      const {text, ...more} = typeof next === 'string' ? {text: next} : next;
      return {
        message: {role: 'assistant', content: text},
        finishReason: 'stop',
        model: 'test',
        ...more,
      };
    },
  };
  const ask = (
    more: Partial<Parameters<typeof askForStructured<{size: number}>>[0]> = {},
  ) =>
    askForStructured<{size: number}>({
      session,
      name: 'size',
      schema,
      messages: [{role: 'user', content: 'How big?'}],
      ...more,
    });
  return {ask, requests};
};

const refusal = (status: number, code?: WalletFailureCode) =>
  new WalletRequestError('Claude: no', status, undefined, code);

it('sends the schema with the question', async () => {
  const {ask, requests} = answering('{"size": 4}');

  await ask();

  expect(requests[0]?.options?.responseFormat).toMatchObject({
    type: 'json',
    name: 'size',
    schema: {required: ['size'], additionalProperties: false},
  });
});

it('reads a fenced answer that writes null for what it leaves out', async () => {
  const {ask} = answering('```json\n{"size": 4, "note": null}\n```');

  expect(await ask()).toEqual({size: 4});
});

it('drops a field that nobody asked for', async () => {
  const {ask, requests} = answering('{"size": 4, "colour": "red"}');

  expect(await ask()).toEqual({size: 4});
  expect(requests).toHaveLength(1);
});

it('sends a wrong answer back once with the reason and the shape', async () => {
  const {ask, requests} = answering('{"size": "big"}', '{"size": 9}');

  expect(await ask()).toEqual({size: 9});
  const correction = requests[1]?.messages.at(-1)?.content;
  expect(correction).toContain('expected number, received string');
  expect(correction).toContain('"required":["size"]');
});

it('does not choose between two answers', async () => {
  const {ask, requests} = answering(
    '{"size": 4} or {"size": 5}',
    '{"size": 5}',
  );

  expect(await ask()).toEqual({size: 5});
  expect(requests[1]?.messages.at(-1)?.content).toContain('more than one');
});

it('takes no object that has none of the fields', async () => {
  const filters = z.object({query: z.string().optional()});
  const {ask, requests} = answering(
    '{"answer": {"query": "wind"}}',
    '{"query": "wind"}',
  );

  expect(await ask({schema: filters as never})).toEqual({query: 'wind'});
  expect(requests).toHaveLength(2);
});

describe('what it says when it gives up', () => {
  it.each([
    ['a form it cannot read', 'no', 'form', 'could not read'],
    ['nothing', '', 'empty', 'empty'],
    [
      'half an answer',
      {text: '{"size": ', finishReason: 'length'},
      'cut',
      'cut off',
    ],
    ['thoughts alone', {text: '', finishReason: 'length'}, 'cut', 'cut off'],
  ] as const)('names %s', async (_name, answer, because, words) => {
    const {ask, requests} = answering(answer, answer, '{"size": 1}');

    const error = await ask().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(UnusableAnswer);
    expect(error).toMatchObject({
      because,
      answers: 2,
      message: expect.stringContaining(words),
    });
    expect(requests).toHaveLength(2);
  });

  it('names the check that refused it, and not the form', async () => {
    const {ask} = answering('{"size": 4}', '{"size": 5}');

    await expect(
      ask({findProblem: ({size}) => `${size} is too small.`}),
    ).rejects.toMatchObject({
      because: 'refused',
      message: expect.stringContaining('5 is too small.'),
    });
  });

  it('does not ask again when the provider held the answer back', async () => {
    const {ask, requests} = answering({
      text: '',
      finishReason: 'contentFilter',
    });

    await expect(ask()).rejects.toMatchObject({
      because: 'withheld',
      message: expect.stringContaining('provider'),
    });
    expect(requests).toHaveLength(1);
  });
});

it('takes an answer that was complete before the limit cut it', async () => {
  const {ask} = answering({
    text: '{"size": 4}\nI chose this size bec',
    finishReason: 'length',
  });

  expect(await ask()).toEqual({size: 4});
});

it('asks a cut answer to be shorter', async () => {
  const {ask, requests} = answering(
    {text: '{"size', finishReason: 'length'},
    '{"size": 4}',
  );

  expect(await ask()).toEqual({size: 4});
  expect(requests[1]?.messages.at(-1)?.content).toContain('cut off');
});

describe('a provider that refuses the request', () => {
  it.each([
    [400, 'provider_refused'],
    [400, undefined],
    [422, 'provider_refused'],
    [404, 'model_unavailable'],
  ] as const)(
    'is asked once more without the format, after %s %s',
    async (status, code) => {
      const {ask, requests} = answering(refusal(status, code), '{"size": 4}');

      expect(await ask()).toEqual({size: 4});
      expect(requests[1]?.options).not.toHaveProperty('responseFormat');
      expect(requests).toHaveLength(2);
    },
  );

  it('is not sent the format again for the correction', async () => {
    const {ask, requests} = answering(refusal(400), 'four', '{"size": 4}');

    expect(await ask()).toEqual({size: 4});
    expect(requests).toHaveLength(3);
    expect(requests[2]?.options).not.toHaveProperty('responseFormat');
  });

  it('keeps its own reason when it refuses that too', async () => {
    const {ask, requests} = answering(refusal(400), refusal(400));

    await expect(ask()).rejects.toThrow('Claude: no');
    expect(requests).toHaveLength(2);
  });

  it.each([
    [429, 'account_limit'],
    [403, 'provider_refused'],
    [502, undefined],
  ] as const)('is left alone after %s %s', async (status, code) => {
    const {ask, requests} = answering(refusal(status, code), '{"size": 4}');

    await expect(ask()).rejects.toThrow('Claude: no');
    expect(requests).toHaveLength(1);
  });
});

it('never takes more requests than it may', async () => {
  const refused = answering(refusal(400), 'four', '{"size": 4}');
  await expect(refused.ask({requests: 2})).rejects.toMatchObject({
    because: 'form',
    answers: 1,
  });
  expect(refused.requests).toHaveLength(2);
});
