import {runConversation} from '@tensorpass/aiconnect';
import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {expect, expectTypeOf, it, vi} from 'vitest';

import type {
  ChatRequest,
  ConversationOptions,
  ProviderSession,
  ToolSource,
} from '@tensorpass/aiconnect';
import type {ChatTurn} from '@tensorpass/aiconnect-react';

import {App} from '#/features/for-tensorpass/data/example-site';

/**
 * What the page for the TensorPass team says about AI Connect. A test that
 * fails here after an upgrade means good news, and a finding to take out.
 */
const USAGE = {inputTokens: 100, outputTokens: 20, cachedInputTokens: 0};
const JSON_ANSWER: ChatRequest['options'] = {
  responseFormat: {type: 'json', name: 'kit', schema: {type: 'object'}},
};

const model = () => {
  const chat = vi
    .fn<ProviderSession['chat']>()
    .mockResolvedValueOnce({
      message: {
        role: 'assistant',
        content: '',
        toolCalls: [{id: 'a', name: 'search', arguments: {}}],
      },
      finishReason: 'toolCalls',
      model: 'test',
      usage: USAGE,
    })
    .mockResolvedValueOnce({
      message: {role: 'assistant', content: 'A compass.'},
      finishReason: 'stop',
      model: 'test',
      usage: USAGE,
    });
  return {providerId: 'test', model: 'test', chat};
};

const tools: ToolSource = {
  listTools: async () => [
    {name: 'search', description: 'Search', inputSchema: {type: 'object'}},
  ],
  callTool: async () => 'night-compass',
};

it('gives no usage of a conversation, in a run or in a turn of a chat', async () => {
  const session = model();
  const added = await runConversation({
    session,
    messages: [{role: 'user', content: 'What do I need at night?'}],
    tools,
  });

  expect(session.chat).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(added)).not.toContain('Tokens');
  expectTypeOf<ChatTurn>().not.toHaveProperty('usage');
});

it('does not hand request options of a run to the session', async () => {
  const session = model();
  const withOptions = {
    session,
    messages: [{role: 'user' as const, content: 'What do I need at night?'}],
    tools,
    options: JSON_ANSWER,
  };
  await runConversation(withOptions);

  expect(session.chat.mock.calls.map(([{options}]) => options)).toEqual([
    undefined,
    undefined,
  ]);
  expectTypeOf<ConversationOptions>().not.toHaveProperty('options');
});

it('draws the example for a site of one’s own', () => {
  expect(renderToString(createElement(App))).toContain('<button');
});
