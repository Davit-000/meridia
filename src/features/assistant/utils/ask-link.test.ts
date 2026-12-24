import {describe, expect, it} from 'vitest';

import {askHash, questionIn} from '#/features/assistant/utils/ask-link';

describe('a link that opens the assistant with a question', () => {
  it('carries the question as it was written', () => {
    const question = 'Wind under $150? 50% & "calm" #1';
    expect(questionIn(askHash(question))).toBe(question);
    expect(questionIn(decodeURIComponent(askHash('Reserve it')))).toBe(
      'Reserve it',
    );
  });

  it.each(['', 'for-two', 'catalog', 'ask=', 'ask=%20', 'ask=%E0%A4%A'])(
    'finds none in "#%s"',
    (hash) => {
      expect(questionIn(hash)).toBeUndefined();
    },
  );

  it('takes no question longer than the assistant does', () => {
    expect(questionIn(askHash('a'.repeat(1501)))).toBeUndefined();
  });
});
