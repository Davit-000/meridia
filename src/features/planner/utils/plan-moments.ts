import type {PlanStep} from '#/features/planner/utils/plan-kit';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {TripStop} from '#/features/trips/utils/trip-stops';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {checkFor} from '#/features/trips/utils/instrument-checks';

/** One thing the light shows on the path: a stop, or a check made there. */
export type Moment = Readonly<{
  title: string;
  detail: string;
  /** Where on the path it is, in metres walked. */
  metres: number;
  /** The stop whose conditions become known. */
  learns?: number;
  /** Whether the instrument can work there. Missing for a stop. */
  fits?: boolean;
  /** It came out of a search, which goes out from the light. */
  searched?: boolean;
}>;

/** The height, slope and weather of a stop, in one line. */
export const factsOf = (
  stop: TripStop,
  weather?: TripConditions['stops'][number],
) =>
  [
    `${stop.height} m`,
    stop.slope > 0 ? `${stop.slope}° steep` : null,
    weather ? `down to ${weather.coldestC} °C` : null,
    weather ? `gusts of ${weather.gustMs} m/s` : null,
  ]
    .filter(Boolean)
    .join(', ');

/**
 * What the finished lookups say about the trip, in their order. Each instrument
 * is taken once to the stop that decides about it.
 */
export const momentsOf = (
  steps: ReadonlyArray<PlanStep>,
  trip: RealTrip,
  conditions: TripConditions | null,
): ReadonlyArray<Moment> => {
  const checked = new Set<string>();
  return steps
    .filter(({status}) => status === 'done')
    .flatMap(({name, found}): Array<Moment> => {
      if (name === TOOL.tripConditions) {
        return trip.stops.map((stop, index) => ({
          title: stop.name,
          detail: factsOf(stop, conditions?.stops[index]),
          metres: stop.metres,
          learns: index,
        }));
      }
      return found.flatMap(({slug}) => {
        const instrument = instrumentBySlug(slug);
        if (!instrument || checked.has(slug)) return [];
        checked.add(slug);
        const check = checkFor(instrument, trip.stops, conditions);
        // With nothing to compare it with, there is nothing to show.
        if (!check) return [];
        return {
          title: instrument.name,
          detail: check.text,
          metres: check.stop.metres,
          fits: check.fits,
          searched: name === TOOL.searchInstruments,
        };
      });
    });
};
