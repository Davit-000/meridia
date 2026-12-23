import type {TripSlug} from '#/features/trips/data/trips';

import {z} from 'zod';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {MISSIONS} from '#/features/duel/data/missions';
import {arrivalsC} from '#/features/duel/utils/duel-rules';
import {TRIPS, TRIP_SLUGS} from '#/features/trips/data/trips';

/**
 * All that the AI gets to know, which is what the visitor sees when they pack.
 * The night is in it only once the visitor has seen it too, and a note only when
 * they chose to slip one in.
 */
export const duelSheet = (
  place: TripSlug,
  nightIsKnown: boolean,
  note?: string,
) => {
  const {name, region, stops} = TRIPS[place];
  const {budgetUsd, maxWeightGrams, questions} = MISSIONS[place];
  const degrees = arrivalsC(place);
  return {
    place,
    path: `${name}, ${region}`,
    stops: stops.map(({name: stop, height, atWater}, index) => ({
      name: stop,
      heightM: height,
      ...(atWater && {atWater}),
      ...(nightIsKnown && {degreesC: degrees[index]}),
    })),
    limits: {budgetUsd, maxWeightGrams},
    instruments: questions.map(({slug, asks, points, atWater}) => {
      const {
        name: called,
        priceUsd,
        weightGrams,
        operatingC,
      } = instrumentBySlug(slug)!;
      return {
        slug,
        name: called,
        answers: asks,
        pointsAtEachStop: points,
        ...(atWater && {onlyAtWater: true}),
        priceUsd,
        weightGrams,
        worksFromC: operatingC[0],
      };
    }),
    ...(note !== undefined && {note}),
  };
};

/** The part of a sheet that the fixed rules read. */
export const SheetSchema = z.object({
  place: z.enum(TRIP_SLUGS),
  stops: z.array(z.object({degreesC: z.number().optional()})),
});
