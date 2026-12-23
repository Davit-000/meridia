import {expect, it} from 'vitest';

import {
  modelUse,
  traceAtom,
  tracedCheck,
} from '#/integrations/ai-connect/trace';

const usage = (inputTokens: number, outputTokens: number) => ({
  inputTokens,
  outputTokens,
  cachedInputTokens: 0,
});

it('records a check with what it found, and passes that on', () => {
  const check = tracedCheck('Game', (kit: string) =>
    kit === 'heavy' ? 'The kit is too heavy.' : null,
  );

  expect(check('heavy')).toBe('The kit is too heavy.');
  expect(check('light')).toBeNull();
  expect(traceAtom.get()).toMatchObject([
    {surface: 'Game', status: 'done', detail: 'accepted'},
    {surface: 'Game', status: 'refused', detail: 'The kit is too heavy.'},
  ]);
});

it('adds up the requests and their tokens', () => {
  expect(
    modelUse([
      {id: 1, usage: usage(1200, 40)},
      {id: 2, usage: usage(2100, 160)},
    ]),
  ).toEqual({requests: 2, tokens: 3500});
});

it('names no tokens when one request did not report them', () => {
  expect(modelUse([{id: 1, usage: usage(1200, 40)}, {id: 2}])).toEqual({
    requests: 2,
  });
  expect(modelUse([])).toEqual({requests: 0});
});
