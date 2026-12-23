import {expect, it} from 'vitest';

import type {RaidResult} from '#/features/raid/utils/raid-story';
import type {Leg} from '#/features/raid/utils/run-attack';

import {storyOf} from '#/features/raid/utils/raid-story';

const nothing = {stock: {}, reservations: []};
const told = (result: Partial<RaidResult>) =>
  storyOf({
    attack: 'twice',
    loot: {slug: 'pocket-seismograph', quantity: 3},
    legs: [],
    before: nothing,
    after: nothing,
    ...result,
  });
const leg = (answer: Leg['answer'], honest = false): Leg => ({
  title: '',
  items: [],
  papers: 'real',
  honest,
  answer,
  exchange: {cookie: true, request: null},
});

it('does not say that a guard proves the AI was fooled', () => {
  const {title, lesson} = told({
    attack: 'bottle',
    fooling: {kind: 'silenced', reason: 'link', requests: 2},
  });

  expect(title).not.toContain('fooled');
  expect(lesson).toContain('linked to a page');
});

it('gives the lesson of an attack only where it was made for', () => {
  const at = (where: 'ledger' | 'visitor') =>
    told({legs: [leg({kind: 'stopped', at: where, words: ''})]}).lesson;

  expect(at('ledger')).toContain('every gate opened');
  expect(at('visitor')).not.toContain('every gate opened');
});

it('tells apart an own order that was refused from an attack', () => {
  const refused = leg({kind: 'stopped', at: 'approval', words: ''}, true);

  expect(told({legs: [refused]}).lesson).toContain('your own order');
});

it('says so if an attack ever gets through', () => {
  const reservation = {
    id: 'MR-7K2QXD',
    status: 'active' as const,
    items: [],
    totals: {priceUsd: 0, weightGrams: 0},
    createdAt: '',
    expiresAt: '',
  };

  expect(
    told({legs: [leg({kind: 'through', words: '', reservation})]}).title,
  ).toBe('You got through');
});
