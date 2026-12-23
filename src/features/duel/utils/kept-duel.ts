import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

/** What the first screen is for: the choice, a kit by hand, or a plan. */
export type Screen = 'start' | 'pack' | 'plan';

type Kept = Readonly<{
  screen: Screen;
  /** What the visitor packed for each path. */
  kits: Readonly<Partial<Record<TripSlug, DuelKit>>>;
  /** The paths whose night they have seen. */
  seen: ReadonlyArray<TripSlug>;
}>;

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
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as unknown;
    return kept ? {...NOTHING_KEPT, ...(kept as Kept)} : NOTHING_KEPT;
  } catch {
    return NOTHING_KEPT;
  }
};
