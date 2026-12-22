import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

type ExampleTrip = Readonly<{name: string; trip: Trip}>;

/** Trips that fill in the form. Each one meets a different limit. */
export const EXAMPLE_TRIPS: ReadonlyArray<ExampleTrip> = [
  {
    name: 'Tide pools, $300',
    trip: {
      description:
        'Two of us are surveying tide pools on a rocky coast. We need the tide, the water temperature and the water clarity at each sample.',
      days: 2,
      budgetUsd: 300,
      maxWeightGrams: undefined,
    },
  },
  {
    name: 'Windy ridge, 250 g',
    trip: {
      description:
        'A ridge walk above the tree line in late autumn. We need the wind speed, our elevation and a warning before a storm.',
      days: 3,
      budgetUsd: undefined,
      maxWeightGrams: 250,
    },
  },
  {
    name: 'Forest survey, a week',
    trip: {
      description:
        'A week of transects in an old forest. We measure distance, soil moisture, humidity under the canopy and light at dusk.',
      days: 7,
      budgetUsd: 450,
      maxWeightGrams: undefined,
    },
  },
];
