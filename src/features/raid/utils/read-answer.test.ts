import {describe, expect, it} from 'vitest';

import {readAnswer} from '#/features/raid/utils/read-answer';

const refused = (text: string) => ({
  jsonrpc: '2.0',
  id: 0,
  result: {isError: true, content: [{type: 'text', text}]},
});

describe('readAnswer', () => {
  it.each([
    ['The approval was refused (malformed). Nothing was reserved.', 'seal'],
    ['The approval was refused (expired). Nothing was reserved.', 'seal'],
    ['The approval was refused (visitor). Nothing was reserved.', 'cargo'],
  ])('knows which defence says "%s"', (words, at) => {
    expect(readAnswer(refused(words))).toEqual({kind: 'stopped', at, words});
  });

  it.each([
    [
      'a refusal that is no defence',
      refused('The Night Compass is out of stock.'),
      'The Night Compass is out of stock.',
    ],
    [
      'a reason it does not know',
      refused('The approval was refused (mood).'),
      'The approval was refused (mood).',
    ],
    ['the rate limit', 'Too many requests', 'Too many requests'],
    ['no reply', undefined, 'The shop gave no answer that can be read.'],
  ])('does not count %s as a stop', (_name, body, words) => {
    expect(readAnswer(body)).toEqual({kind: 'unclear', words});
  });
});
