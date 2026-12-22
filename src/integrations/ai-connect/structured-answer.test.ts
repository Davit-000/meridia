import type {ChatRequest, ProviderSession} from '@tensorpass/aiconnect';

import {expect, it} from 'vitest';
import {z} from 'zod';

import {askForStructured} from '#/integrations/ai-connect/structured-answer';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

const schema = z.strictObject({size: z.number(), note: z.string().optional()});

/** A session that gives these answers in turn and keeps what it was asked. */
const answering = (...answers: Array<string>) => {
  const requests: Array<ChatRequest> = [];
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    chat: (request) => {
      const content = answers[requests.length] ?? '';
      requests.push(request);
      return Promise.resolve({
        message: {role: 'assistant', content},
        finishReason: 'stop',
        model: 'test',
      });
    },
  };
  const ask = () =>
    askForStructured({
      session,
      name: 'size',
      schema,
      messages: [{role: 'user', content: 'How big?'}],
    });
  return {ask, requests};
};

it('sends the schema with the question', async () => {
  const {ask, requests} = answering('{"size": 4}');

  await ask();

  expect(requests[0]?.options?.responseFormat).toMatchObject({
    type: 'json',
    name: 'size',
    schema: {required: ['size']},
  });
});

it('reads a fenced answer that writes null for what it leaves out', async () => {
  const {ask} = answering('```json\n{"size": 4, "note": null}\n```');

  expect(await ask()).toEqual({size: 4});
});

it('sends a wrong answer back once with the reason', async () => {
  const {ask, requests} = answering('{"size": "big"}', '{"size": 9}');

  expect(await ask()).toEqual({size: 9});
  expect(requests[1]?.messages.at(-1)?.content).toContain('size');
});

it('gives up after the second wrong answer', async () => {
  const {ask} = answering('no', 'still no', '{"size": 1}');

  await expect(ask()).rejects.toThrow(UnusableAnswer);
});
