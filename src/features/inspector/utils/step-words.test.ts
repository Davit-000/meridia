import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {expect, it} from 'vitest';

import {stepWords} from '#/features/inspector/utils/step-words';

const entry = (change: Partial<TraceEntry>): TraceEntry => ({
  id: 1,
  surface: 'Game',
  name: 'Structured answer',
  status: 'done',
  ...change,
});
const usage = {inputTokens: 900, outputTokens: 60, cachedInputTokens: 0};

it('says who is asked, and what is known of the answer', () => {
  expect(stepWords(entry({status: 'running'}), 'own')).toEqual({
    what: 'Request to your AI',
    how: 'waiting',
  });
  expect(stepWords(entry({ms: 3240, usage}), 'own')).toEqual({
    what: 'Request to your AI',
    how: '3.2 s, 960 tokens',
  });
  expect(stepWords(entry({ms: 602}), 'scripted')).toEqual({
    what: 'Request to the script',
    how: '602 ms',
  });
  expect(stepWords(entry({name: 'Model step', ms: 20}), 'free').what).toBe(
    'Request to the free AI',
  );
});

it('names a tool, a passkey and a check of the shop', () => {
  expect(stepWords(entry({name: 'get_guide', ms: 6}), 'own')).toEqual({
    what: 'Tool get_guide',
    how: '6 ms',
  });
  expect(stepWords(entry({name: 'Passkey', status: 'failed'}), 'own')).toEqual({
    what: 'Passkey',
    how: 'failed',
  });
  expect(stepWords(entry({name: 'Shop check', ms: 0}), 'own')).toEqual({
    what: 'Shop check',
    how: 'passed',
  });
  expect(
    stepWords(entry({name: 'Shop check', status: 'refused', ms: 0}), 'own'),
  ).toEqual({what: 'Shop check', how: 'refused'});
});
