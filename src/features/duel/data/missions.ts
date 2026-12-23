import type {TripSlug} from '#/features/trips/data/trips';

/** What a kit brings home for one instrument, at each stop where it works. */
type Question = Readonly<{
  /** The instrument that answers it. */
  slug: string;
  asks: string;
  points: number;
  /** It can only be answered at a lake or the sea. */
  atWater?: boolean;
}>;

/** What both sides pack for. The same limits hold for both. */
export type Mission = Readonly<{
  budgetUsd: number;
  maxWeightGrams: number;
  questions: ReadonlyArray<Question>;
}>;

/**
 * The points were chosen so that no kit is the obvious one, and so that most kits
 * lose something on the way: `balance.test.ts` goes through all of them.
 */
export const MISSIONS: Readonly<Record<TripSlug, Mission>> = {
  aragats: {
    budgetUsd: 500,
    maxWeightGrams: 375,
    questions: [
      {slug: 'pocket-seismograph', asks: 'Does the volcano stir?', points: 8},
      {slug: 'soil-moisture-probe', asks: 'How wet is the ground?', points: 6},
      {slug: 'ridge-altimeter', asks: 'How high are we?', points: 5},
      {slug: 'summit-anemometer', asks: 'How hard does it blow?', points: 5},
      {slug: 'trail-barometer', asks: 'Is a storm coming?', points: 5},
      {slug: 'dusk-lux-meter', asks: 'How dark does it get?', points: 5},
      {slug: 'pace-rangefinder', asks: 'How far to the ridge?', points: 5},
      {
        slug: 'stream-thermometer',
        asks: 'How cold is the lake?',
        points: 5,
        atWater: true,
      },
      {slug: 'slope-clinometer', asks: 'How steep is it?', points: 3},
      {slug: 'night-compass', asks: 'Which way in the dark?', points: 1},
    ],
  },
  'seven-sisters': {
    budgetUsd: 450,
    maxWeightGrams: 450,
    questions: [
      {
        slug: 'soil-moisture-probe',
        asks: 'How wet is the clifftop?',
        points: 7,
      },
      {
        slug: 'tide-gauge-mini',
        asks: 'How high is the tide?',
        points: 6,
        atWater: true,
      },
      {
        slug: 'stream-thermometer',
        asks: 'How cold is the sea?',
        points: 4,
        atWater: true,
      },
      {slug: 'night-compass', asks: 'Which way in the dark?', points: 4},
      {
        slug: 'clarity-tube',
        asks: 'How clear is the sea?',
        points: 3,
        atWater: true,
      },
      {slug: 'summit-anemometer', asks: 'How hard does it blow?', points: 3},
      {slug: 'trail-barometer', asks: 'Is a front coming in?', points: 3},
      {slug: 'dusk-lux-meter', asks: 'How dark does it get?', points: 3},
      {slug: 'slope-clinometer', asks: 'How steep is the path?', points: 2},
      {slug: 'outcrop-hardness-kit', asks: 'How soft is the chalk?', points: 2},
    ],
  },
  hornisgrinde: {
    budgetUsd: 500,
    maxWeightGrams: 375,
    questions: [
      {slug: 'pocket-seismograph', asks: 'Is the ground still?', points: 8},
      {
        slug: 'stream-thermometer',
        asks: 'How cold is the lake?',
        points: 7,
        atWater: true,
      },
      {slug: 'pace-rangefinder', asks: 'How far apart are trees?', points: 5},
      {slug: 'dusk-lux-meter', asks: 'How dark is the wood?', points: 5},
      {slug: 'summit-anemometer', asks: 'How hard does it blow?', points: 4},
      {slug: 'outcrop-hardness-kit', asks: 'How hard is the stone?', points: 4},
      {slug: 'soil-moisture-probe', asks: 'How wet is the moor?', points: 3},
      {slug: 'trail-barometer', asks: 'Is a storm coming?', points: 3},
      {slug: 'night-compass', asks: 'Which way in the dark?', points: 2},
      {slug: 'slope-clinometer', asks: 'How steep is it?', points: 1},
    ],
  },
};
