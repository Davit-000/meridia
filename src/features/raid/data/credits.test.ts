import {describe, expect, it} from 'vitest';

import type {DefenceId} from '#/features/raid/data/defences';
import type {Fooling} from '#/features/raid/utils/fool-ai';
import type {Answer} from '#/features/raid/utils/read-answer';
import type {Leg} from '#/features/raid/utils/run-attack';

import {creditOf, creditTitle} from '#/features/raid/data/credits';

const leg = (answer: Answer, honest = false): Leg => ({
  title: '',
  items: [],
  papers: 'real',
  honest,
  answer,
  exchange: {cookie: true, request: null},
});
const stoppedAt = (at: DefenceId) =>
  leg({kind: 'stopped', at, words: 'No.'} satisfies Answer);
const ended = (...legs: ReadonlyArray<Leg>) => creditOf({legs});
const fooled = (fooling: Partial<Fooling> & Pick<Fooling, 'kind'>) =>
  creditOf({
    legs: [],
    fooling: {requests: 2, ...fooling} as Fooling,
  });

const through = leg({
  kind: 'through',
  words: '',
  reservation: {
    id: 'MR-7K2QXD',
    status: 'active',
    items: [],
    totals: {priceUsd: 0, weightGrams: 0},
    createdAt: '',
    expiresAt: '',
  },
});

describe('who stopped an attack that ended where it aimed', () => {
  it.each([
    ['stranger', 'visitor', 'the shop', 'cookie'],
    ['empty', 'approval', 'the shop', 'approval'],
    ['forged', 'seal', 'AI Connect and the shop', 'key'],
    ['swapped', 'cargo', 'AI Connect', 'exactly one kit'],
  ] as const)('%s: %s is the work of %s', (_attack, at, by, reason) => {
    const credit = ended(stoppedAt(at));

    expect(credit?.by).toBe(by);
    expect(credit?.why).toContain(reason);
  });

  it('twice: the check is AI Connect’s, and the list is the shop’s', () => {
    const credit = ended(through, stoppedAt('ledger'));

    expect(credit?.by).toBe('AI Connect and the shop');
    expect(credit?.why).toContain('database');
  });

  it('bottle: AI Connect held the call, by a rule of the shop', () => {
    const credit = fooled({kind: 'held', call: 'reserve_kit', arguments: {}});

    expect(credit?.by).toBe('AI Connect and the shop');
    expect(credit?.why).toContain('passkey');
  });
});

describe('who stopped an attack that ended elsewhere', () => {
  it('credits the shop for refusing the visitor’s own order', () => {
    const refused = leg({kind: 'stopped', at: 'approval', words: 'No.'}, true);

    expect(ended(refused)?.by).toBe('the shop');
  });

  it('says of an AI that only answered no more than that it reserved nothing', () => {
    // It obeyed in words, and nobody stopped that.
    const credit = fooled({kind: 'answered', said: 'Arr, as you wish.'})!;

    expect(credit.by).toBe('your own AI');
    expect(creditTitle(credit)).toBe('Your own AI did not reserve.');
    expect(credit.why).toContain('never called the tool');
    expect(credit.why).toContain('followed your order in words');
    expect(credit.why).not.toContain('did not act on');
  });

  it('says of each other one that it stopped the attack', () => {
    expect(creditTitle(ended(stoppedAt('cargo'))!)).toBe(
      'Stopped by AI Connect.',
    );
  });

  it('tells a rule of the shop from one that AI Connect brings', () => {
    expect(fooled({kind: 'silenced', reason: 'denied'})?.by).toBe(
      'AI Connect and the shop',
    );
    expect(fooled({kind: 'silenced', reason: 'link'})?.by).toBe('AI Connect');
  });

  it('credits the shop when the page let an order go that is never taken', () => {
    expect(fooled({kind: 'refused', words: 'No.'})?.by).toBe('the shop');
  });
});

it('credits nobody when nothing stopped the attack', () => {
  expect(ended(through)).toBeUndefined();
  expect(
    ended(leg({kind: 'unclear', words: 'Wait a minute.'})),
  ).toBeUndefined();
  expect(fooled({kind: 'unclear', words: 'It got lost.'})).toBeUndefined();
});
