import type {TripStop} from '#/features/trips/utils/trip-stops';

import {FRAME, METRES_PER_DEGREE} from '#/features/trips/data/map-frame';
import {TRIP_PATHS} from '#/features/trips/data/trip-paths';
import {stopsAlong} from '#/features/trips/utils/trip-stops';

export const TRIP_SLUGS = ['aragats', 'seven-sisters', 'hornisgrinde'] as const;

export type TripSlug = (typeof TRIP_SLUGS)[number];

/**
 * A real path that people walk. Its points, heights, water and woods come from
 * open data: see `scripts/make-trips.ts`.
 */
export type RealTrip = Readonly<{
  slug: TripSlug;
  name: string;
  /** The name in a sentence, where it takes an article. */
  called: string;
  region: string;
  metresPerUnit: number;
  centre: readonly [number, number];
  path: (typeof TRIP_PATHS)[string]['path'];
  /** The shore, where the trip is at the sea. */
  coast?: (typeof TRIP_PATHS)[string]['coast'];
  stops: ReadonlyArray<TripStop>;
  /** How many times higher than real the drawing is. */
  lift: number;
  /** A place at sea nearby, for the tide. */
  sea?: Readonly<{lat: number; lon: number}>;
  /** What the form starts with. */
  brief: Readonly<{
    description: string;
    days: number;
    budgetUsd?: number;
    maxWeightGrams?: number;
  }>;
}>;

const aragats = TRIP_PATHS['aragats']!;
const sisters = TRIP_PATHS['seven-sisters']!;
const hornisgrinde = TRIP_PATHS['hornisgrinde']!;

/** Two of the paths start at a lake. */
const byLake = (stop: TripStop): TripStop =>
  stop.kind === 'start' ? {...stop, atWater: true} : stop;

export const TRIPS: Readonly<Record<TripSlug, RealTrip>> = {
  aragats: {
    ...aragats,
    slug: 'aragats',
    name: 'Mount Aragats',
    called: 'Mount Aragats',
    region: 'Armenia, to the south summit',
    stops: stopsAlong(aragats.path, {
      start: 'Lake Kari',
      highest: 'South summit',
      highestMetres: 3879,
    }).map(byLake),
    lift: 1,
    brief: {
      description:
        'We climb to the south summit. We need our height, the wind and the angle of the steep part, and a warning when the pressure drops.',
      days: 2,
      // Above $500 a second person has to approve it.
      budgetUsd: 500,
    },
  },
  'seven-sisters': {
    ...sisters,
    slug: 'seven-sisters',
    name: 'Seven Sisters',
    called: 'the Seven Sisters',
    region: 'England, over the chalk cliffs',
    stops: stopsAlong(sisters.path, {
      start: 'Cuckmere Haven',
      highest: 'The highest cliff',
      end: 'Birling Gap',
    }).map((stop) =>
      stop.kind === 'start' || stop.kind === 'end'
        ? {...stop, atWater: true, onShore: true}
        : stop,
    ),
    lift: 2.5,
    sea: {lat: 50.74, lon: 0.17},
    brief: {
      description:
        'We survey the rock pools below the cliffs. We need the tide, the water temperature and how clear the water is.',
      days: 2,
      budgetUsd: 300,
    },
  },
  hornisgrinde: {
    ...hornisgrinde,
    slug: 'hornisgrinde',
    name: 'Hornisgrinde',
    called: 'Hornisgrinde',
    region: 'Germany, in the Black Forest',
    stops: stopsAlong(hornisgrinde.path, {
      start: 'Mummelsee',
      highest: 'Hornisgrinde',
      highestMetres: 1164,
      end: 'Seibelseckle',
    }).map(byLake),
    lift: 1,
    brief: {
      description:
        'We map old forest along the path. We need distances between trees, the soil moisture and bearings after dark.',
      days: 3,
      maxWeightGrams: 400,
    },
  },
};

/** Where a stop is in the world, to ask for its weather. */
export const worldPlaceOf = (
  {centre: [lon, lat], metresPerUnit}: RealTrip,
  {x, y}: Pick<TripStop, 'x' | 'y'>,
) => ({
  lat: lat - ((y - FRAME.height / 2) * metresPerUnit) / METRES_PER_DEGREE,
  lon:
    lon +
    ((x - FRAME.width / 2) * metresPerUnit) /
      (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180)),
});
