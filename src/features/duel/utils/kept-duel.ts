import {z} from 'zod';

import {NOTE_IDS, OWN_NOTE_LENGTH} from '#/features/duel/data/notes';
import {TRIP_SLUGS} from '#/features/trips/data/trips';

const KeptSchema = z.object({
  /** The way in, or the kit being packed. A tab can still hold older ones. */
  screen: z.enum(['start', 'pack']).catch('start'),
  /** What the visitor packed for each path. */
  kits: z.partialRecord(z.enum(TRIP_SLUGS), z.array(z.string())),
  /** The paths whose night they have seen. */
  seen: z.array(z.enum(TRIP_SLUGS)),
  /** The note that their AI gets in the next game. */
  note: z.enum([...NOTE_IDS, 'own']).optional(),
  /** What they wrote for a note of their own, to go on with it. */
  ownNote: z.string().max(OWN_NOTE_LENGTH).optional(),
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
