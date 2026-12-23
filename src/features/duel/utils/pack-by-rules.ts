import type {TripSlug} from '#/features/trips/data/trips';
import type {DuelKit} from '#/features/duel/utils/duel-rules';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {MISSIONS} from '#/features/duel/data/missions';
import {kitProblem} from '#/features/duel/utils/duel-rules';
import {TRIPS} from '#/features/trips/data/trips';

/** What the rules say of each instrument that they take. */
export const RULE_REASON = 'Among the most points for its price.';

/**
 * A kit by a fixed rule, for a visitor without an AI. It takes the most points
 * for the money and does not think of the cold. Only once the visitor knows the
 * night does the rule know it too, and leaves out what stops on the way.
 */
export const packByRules = (place: TripSlug, coldestC = Infinity): DuelKit => {
  const {stops} = TRIPS[place];
  const {questions} = MISSIONS[place];
  const forTheMoney = ({slug, points, atWater}: (typeof questions)[number]) =>
    (points * stops.filter((stop) => !atWater || stop.atWater).length) /
    instrumentBySlug(slug)!.priceUsd;
  return questions
    .filter(({slug}) => instrumentBySlug(slug)!.operatingC[0] <= coldestC)
    .toSorted((a, b) => forTheMoney(b) - forTheMoney(a))
    .reduce<DuelKit>((kit, {slug}) => {
      const next = [...kit, slug];
      return kitProblem(place, next) === null ? next : kit;
    }, []);
};
