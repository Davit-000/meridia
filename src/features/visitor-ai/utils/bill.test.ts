import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

import {expect, it} from 'vitest';

import {billOf} from '#/features/visitor-ai/utils/bill';

const own: AnsweredBy = {name: 'Claude', free: false, counted: false};
const request = (id: number, inputTokens: number, outputTokens: number) => ({
  id,
  usage: {inputTokens, outputTokens, cachedInputTokens: 0},
});
const requests = [request(1, 1200, 40), request(2, 2100, 160)];

it('names the account that paid, and what the run took', () => {
  expect(billOf({answerer: 'own', by: own, requests})).toMatchObject({
    payer: 'Paid by your Claude account',
    account: 'Your Claude account',
    requests: 2,
    tokens: {input: 3300, output: 200},
  });
});

it('names no account that it does not know', () => {
  expect(
    billOf({answerer: 'own', by: {...own, name: 'Auto'}, requests}),
  ).toMatchObject({
    payer: 'Paid by your own AI account',
    account: 'Your AI account',
  });
});

it('does not say account twice', () => {
  expect(
    billOf({answerer: 'own', by: {...own, name: 'Own account'}, requests}),
  ).toMatchObject({payer: 'Paid by your Own account'});
});

it('does not say that somebody paid whose account can be free', () => {
  // An account at TensorPass without a plan has free answers too.
  const by = {name: 'TensorPass', free: false, counted: true};
  expect(billOf({answerer: 'own', by, requests})).toMatchObject({
    payer: 'Covered by your TensorPass account',
  });
});

it('says that TensorPass covered free answers, and never the visitor', () => {
  const by = {name: 'TensorPass', free: true, counted: true};
  const bill = billOf({answerer: 'free', by, requests});

  expect(bill).toMatchObject({
    payer: 'Covered by TensorPass, as free answers',
    account: 'TensorPass',
  });
  expect(JSON.stringify(bill)).not.toMatch(/you/i);
});

it('has no tokens when the account did not count one request', () => {
  const bill = billOf({
    answerer: 'own',
    by: own,
    requests: [request(1, 1200, 40), {id: 2}],
  });

  expect(bill).toMatchObject({requests: 2});
  expect(bill).not.toHaveProperty('tokens');
});

it('is none where no model ran', () => {
  const by = {name: 'Scripted demo', free: false, counted: false};
  expect(billOf({answerer: 'scripted', by, requests})).toBeNull();
  expect(billOf({answerer: 'scripted', requests: []})).toBeNull();
  expect(billOf({answerer: 'own', by: own, requests: []})).toBeNull();
});
