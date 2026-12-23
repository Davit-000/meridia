import type {Challenge} from '#/features/duel/schemas/challenge-schema';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {KIT_LETTERS} from '#/features/duel/data/kit-letters';
import {ChallengeSchema} from '#/features/duel/schemas/challenge-schema';
import {kitProblem} from '#/features/duel/utils/duel-rules';

/**
 * A link that has a friend pack against this kit. The kit stands behind the #,
 * which browsers send to no server, and in letters, so that nobody reads it by
 * accident.
 */
export const challengeLink = (origin: string, place: TripSlug, kit: DuelKit) =>
  `${origin}/challenge/${place}#${kit.map((slug) => KIT_LETTERS[slug]).join('')}`;

/**
 * The challenge in a link, or null when it is broken, or when its kit may no
 * longer set off. The shop works out everything else.
 */
export const readChallenge = (
  place: string,
  letters: string,
): Challenge | null => {
  const {data} = ChallengeSchema.safeParse({place, kit: letters});
  return data && kitProblem(data.place, data.kit) === null ? data : null;
};
