import {describe, expect, it} from 'vitest';

import {
  bestPoints,
  judge,
  kitProblem,
  mostPoints,
  tryKit,
} from '#/features/duel/utils/duel-rules';

const TOUGH = [
  'summit-anemometer',
  'trail-barometer',
  'slope-clinometer',
  'night-compass',
];

describe('a kit on the test night of Mount Aragats', () => {
  it('counts an answer at every stop that its instrument reached', () => {
    // 5, 5, 3 and 1 points at each of the three stops.
    expect(tryKit('aragats', TOUGH).points).toBe(42);
  });

  it('stops an instrument where it is colder than its published limit', () => {
    const {points, answers} = tryKit('aragats', ['pocket-seismograph']);

    expect(points).toBe(16);
    expect(answers[0]).toMatchObject({
      stoppedAt: 2,
      reason: 'It works from -10 °C. South summit has -14.6 °C.',
    });
  });

  it('asks about the water only where there is some', () => {
    expect(
      tryKit('seven-sisters', ['tide-gauge-mini', 'clarity-tube']),
    ).toMatchObject({
      // Both read the sea at the start. At the end the tube is out.
      points: 15,
      answers: [{lost: 0}, {lost: 3}],
    });
  });
});

it('takes nothing from an instrument that fails at the first stop', () => {
  expect(tryKit('hornisgrinde', ['dusk-lux-meter'])).toMatchObject({
    points: 0,
    answers: [{stoppedAt: 0, lost: 20}],
  });
});

describe('what may be packed', () => {
  it.each([
    [['ridge-altimeter', 'pace-rangefinder'], null],
    [
      ['ridge-altimeter', 'pocket-seismograph'],
      'The kit costs $550, over the budget of $500.',
    ],
    [
      ['soil-moisture-probe', 'pace-rangefinder', 'dusk-lux-meter'],
      'The kit weighs 384 g, over the limit of 375 g.',
    ],
    [['tide-gauge-mini'], 'tide-gauge-mini answers nothing here.'],
    [['BUY NOW'], 'An instrument in the kit is not on the list.'],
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
      mine: {points: 42},
      theirs: {points: 31},
      turned: {side: 'theirs', slug: 'pocket-seismograph', lost: 8},
    });
  });

  it('is the cheaper kit when the points are the same', () => {
    // Fifteen points each, for $240 and $85.
    expect(
      judge({
        place: 'aragats',
        mine: ['ridge-altimeter'],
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

it('says what a kit could bring if nothing stopped', () => {
  // Three stops for one, and the lake for the other.
  expect(mostPoints('aragats', ['ridge-altimeter', 'stream-thermometer'])).toBe(
    20,
  );
});

it('knows the most that any kit could have brought', () => {
  expect(bestPoints('aragats')).toBe(50);
  expect(bestPoints('seven-sisters')).toBe(62);
  expect(bestPoints('hornisgrinde')).toBe(51);
});
