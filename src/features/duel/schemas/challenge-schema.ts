import {z} from 'zod';

import {KIT_LETTERS} from '#/features/duel/data/kit-letters';
import {MAX_KIT_LINES} from '#/features/reservations/schemas/kit-schema';
import {TRIP_SLUGS} from '#/features/trips/data/trips';

const SLUGS: ReadonlyMap<string, string> = new Map(
  Object.entries(KIT_LETTERS).map(([slug, letter]) => [letter, slug]),
);

/**
 * What a link may hold: one of our paths, and a letter for each instrument.
 * Anyone can write a link, so there is no room in it for words, points or names.
 */
export const ChallengeSchema = z.object({
  place: z.enum(TRIP_SLUGS),
  kit: z
    .string()
    .min(1)
    .max(MAX_KIT_LINES)
    .transform((letters, context) =>
      [...letters].map((letter) => {
        const slug = SLUGS.get(letter);
        if (slug) return slug;
        context.addIssue('This letter stands for no instrument.');
        return z.NEVER;
      }),
    ),
});

export type Challenge = z.infer<typeof ChallengeSchema>;
