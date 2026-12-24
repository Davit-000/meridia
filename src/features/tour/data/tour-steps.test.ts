import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

import {ATTACKS} from '#/features/raid/data/attacks';
import {creditOf} from '#/features/raid/data/credits';
import {MORE_TO_SEE, TOUR_STEPS} from '#/features/tour/data/tour-steps';

const sentences = (text: string) => text.match(/[.!?](?=\s|$)/g)?.length;

describe('the tour', () => {
  it('has three steps: the assistant, the attacks, the planner', () => {
    expect(TOUR_STEPS.map(({link}) => link.to)).toEqual([
      '/instruments/$slug',
      '/rob-the-shop',
      '/planner',
    ]);
  });

  it('says how and why in one sentence each', () => {
    for (const {how, why} of TOUR_STEPS) {
      expect([sentences(how), sentences(why)]).toEqual([1, 1]);
      expect(`${how} ${why}`.length).toBeLessThan(120);
    }
  });

  it('leads with an attack that AI Connect stops', () => {
    const {attack} = TOUR_STEPS[1].link.search;
    const {aim, title} = ATTACKS[attack];
    const leg = {
      title: '',
      items: [],
      papers: 'real',
      answer: {kind: 'stopped', at: aim, words: ''},
      exchange: {cookie: true, request: null},
    } as const;
    expect(creditOf({legs: [leg]})?.by).toBe('AI Connect');
    expect(TOUR_STEPS[1].how).toContain(title);
  });

  it('is the same in the README', () => {
    const readme = readFileSync('README.md', 'utf8');
    for (const {title} of [...TOUR_STEPS, ...MORE_TO_SEE]) {
      expect(readme).toContain(`[${title}](https://meridian.`);
    }
  });
});
