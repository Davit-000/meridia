import {expect, it} from 'vitest';

import {judge} from '#/features/duel/utils/duel-rules';
import {verdictWords} from '#/features/duel/utils/verdict-words';

const words = (mine: Array<string>, theirs: Array<string>) => {
  const duel = {place: 'aragats', mine, theirs} as const;
  return verdictWords(duel, judge(duel), 'Your AI');
};

it('names the winner, and what cost the other side the most', () => {
  expect(
    words(['ridge-altimeter'], ['clarity-tube', 'pocket-seismograph']),
  ).toEqual({
    title: 'You win, 12 to 10',
    why: 'Your Ridge Altimeter brought 12 points, and the other kit had none. Your AI’s Pocket Seismograph stopped at South summit, which cost 3 points.',
  });
});

it('says what made the difference when nothing stopped', () => {
  expect(words(['slope-clinometer'], ['ridge-altimeter'])).toEqual({
    title: 'Your AI wins, 12 to 3',
    why: 'Its Ridge Altimeter brought 12 points, and you had none.',
  });
});

it('explains a win by price', () => {
  expect(words(['pocket-seismograph'], ['trail-barometer'])).toEqual({
    title: 'Your AI wins at 6 points each',
    why: 'With the same points the cheaper kit wins: $85 against $310.',
  });
});

it('leaves the same kit undecided', () => {
  expect(words(['night-compass'], ['night-compass'])).toEqual({
    title: 'Nobody wins, 9 to 9',
    why: 'You both packed the same kit.',
  });
});
