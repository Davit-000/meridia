import {z} from 'zod';

import {TRIP_SLUGS} from '#/features/trips/data/trips';

const KeptSchema = z.object({
  /** What the first screen is for: the choice, a kit by hand, or a plan. */
  screen: z.enum(['start', 'pack', 'plan']),
  /** What the visitor packed for each path. */
  kits: z.partialRecord(z.enum(TRIP_SLUGS), z.array(z.string())),
  /** The paths whose night they have seen. */
  seen: z.array(z.enum(TRIP_SLUGS)),
});

type Kept = z.infer<typeof KeptSchema>;

export type Screen = Kept['screen'];

export const NOTHING_KEPT: Kept = {screen: 'start', kits: {}, seen: []};

const KEY = 'meridian:duel';

/** Keeps a kit for the tab, since turning the script on loads the page again. */
export const keepDuel = (kept: Kept) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Without storage, it lasts as long as the page.
  }
};

export const keptDuel = (): Kept => {
  try {
    return KeptSchema.parse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'));
  } catch {
    return NOTHING_KEPT;
  }
};
