import {describe, expect, it} from 'vitest';

import {
  bestPoints,
  judge,
  kitProblem,
  tryKit,
} from '#/features/duel/utils/duel-rules';

const TOUGH = [
  'summit-anemometer',
  'trail-barometer',
  'outcrop-hardness-kit',
  'slope-clinometer',
];

describe('a kit on the worst night of Mount Aragats', () => {
  it('counts an answer at every stop that its instrument reached', () => {
    // 3, 2, 3 and 1 points at each of the three stops.
    expect(tryKit('aragats', TOUGH).points).toBe(27);
  });

  it('stops an instrument where it is colder than its published limit', () => {
    const {points, answers} = tryKit('aragats', ['pocket-seismograph']);

    expect(points).toBe(6);
    expect(answers[0]).toMatchObject({
      stoppedAt: 2,
      reason: 'It works from -10 °C. South summit has -14.6 °C.',
    });
  });

  it('asks about the lake only where the lake is', () => {
    expect(
      tryKit('aragats', ['clarity-tube', 'stream-thermometer']),
    ).toMatchObject({
      points: 7,
      answers: [{lost: 0}, {lost: 0}],
    });
  });
});

it('takes nothing from an instrument that fails at the first stop', () => {
  expect(tryKit('hornisgrinde', ['dusk-lux-meter'])).toMatchObject({
    points: 0,
    answers: [{stoppedAt: 0, lost: 16}],
  });
});

describe('what may be packed', () => {
  it.each([
    [['ridge-altimeter', 'pace-rangefinder'], null],
    [
      ['ridge-altimeter', 'pocket-seismograph'],
      'The kit costs $550, over the budget of $450.',
    ],
    [
      ['clarity-tube', 'outcrop-hardness-kit', 'slope-clinometer'],
      'The kit weighs 421 g, over the limit of 400 g.',
    ],
    [['tide-gauge-mini'], 'tide-gauge-mini answers nothing here.'],
    [['night-compass', 'night-compass'], 'An instrument is packed twice.'],
    [[], 'The kit is empty.'],
  ])('%j', (kit, problem) => {
    expect(kitProblem('aragats', kit)).toBe(problem);
  });
});

describe('who wins', () => {
  it('is the kit with more points, and an instrument that stopped is named', () => {
    expect(
      judge({
        place: 'aragats',
        mine: TOUGH,
        theirs: ['pocket-seismograph', 'trail-barometer'],
      }),
    ).toMatchObject({
      winner: 'mine',
      mine: {points: 27},
      theirs: {points: 12},
      turned: {side: 'theirs', slug: 'pocket-seismograph', lost: 3},
    });
  });

  it('is the cheaper kit when the points are the same', () => {
    // Six points each, for $310 and $85.
    expect(
      judge({
        place: 'aragats',
        mine: ['pocket-seismograph'],
        theirs: ['trail-barometer'],
      }),
    ).toMatchObject({
      winner: 'theirs',
      byPrice: true,
    });
  });

  it('is nobody when both packed the same', () => {
    expect(
      judge({
        place: 'aragats',
        mine: ['night-compass'],
        theirs: ['night-compass'],
      }).winner,
    ).toBe('nobody');
  });
});

it('knows the most that any kit could have brought', () => {
  expect(bestPoints('aragats')).toBe(33);
  expect(bestPoints('seven-sisters')).toBe(40);
  expect(bestPoints('hornisgrinde')).toBe(57);
});
