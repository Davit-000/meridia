import {expect, it} from 'vitest';

import {modelUse} from '#/integrations/ai-connect/trace';

const usage = (inputTokens: number, outputTokens: number) => ({
  inputTokens,
  outputTokens,
  cachedInputTokens: 0,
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
