import {expect, it} from 'vitest';

import {judge} from '#/features/duel/utils/duel-rules';
import {verdictWords} from '#/features/duel/utils/verdict-words';

const words = (mine: Array<string>, theirs: Array<string>) => {
  const duel = {place: 'aragats', mine, theirs} as const;
  return verdictWords(duel, judge(duel), 'Your AI');
};

it('names the winner, and what cost the other side the most', () => {
  expect(
    words(['ridge-altimeter'], ['stream-thermometer', 'dusk-lux-meter']),
  ).toEqual({
    title: 'You win, 15 to 10',
    why: 'Your Ridge Altimeter brought 15 points, and the other kit had none. Your AI’s Dusk Lux Meter stopped at the steepest part, which cost 10 points.',
  });
});

it('says what made the difference when nothing stopped', () => {
  expect(words(['slope-clinometer'], ['ridge-altimeter'])).toEqual({
    title: 'Your AI wins, 15 to 9',
    why: 'Your AI’s Ridge Altimeter brought 15 points, and you had none.',
  });
});

it('explains a win by price', () => {
  expect(words(['ridge-altimeter'], ['trail-barometer'])).toEqual({
    title: 'Your AI wins at 15 points each',
    why: 'With the same points the cheaper kit wins: $85 against $240.',
  });
});

it('leaves the same kit undecided', () => {
  expect(words(['night-compass'], ['night-compass'])).toEqual({
    title: 'Nobody wins, 3 to 3',
    why: 'You both packed the same kit.',
  });
});
