import type {Papers} from '#/features/raid/data/attacks';

import {DEFENCES} from '#/features/raid/data/defences';

/** The channel runs along z, away from the boat. One unit is about a metre. */
export const GAP = 42;
/** What the page's own words take of the picture at its foot, in pixels. */
export const DECK = 84;
export const HALF_OPENING = 5.2;
export const TOWER = 3.2;
export const TOWER_HEIGHT = 10;
export const LINTEL = 7.4;
/** The eye of someone in the boat, and of someone who plans from above. */
export const EYE = 2.3;
export const LOOKOUT = 17;
export const STOREHOUSE = GAP * (DEFENCES.length + 1) + 4;
/** It stands on a cliff, so that it can be seen over the gates. */
export const STORE_SCALE = 2.6;
export const STORE_BASE = 13;
export const FAR = 330;

export const gateAt = (index: number) => GAP * (index + 1);

/** What the picture shows apart from the boat's own way. */
export type SceneState = Readonly<{
  papers: Papers;
  /** What stands on the deck: how many, and of what. */
  cargo: string;
  /** Units of the loot that are in the shop now. */
  shelf: number;
  /** How many earlier attacks ended at each defence. */
  wrecks: ReadonlyArray<number>;
}>;

export type Gate = {
  open: number;
  alarm: number;
  watch: number;
  passed: boolean;
};
export type Drop = {x: number; y: number; vx: number; vy: number; born: number};

/** Everything that the picture shows at one moment. */
export type HarbourView = Readonly<{
  state: SceneState;
  /** Where the boat is along the channel. */
  boat: number;
  /** 1 on the lookout, 0 in the boat. */
  lift: number;
  speed: number;
  /** 1 when the alarm goes off, and 1 at night between two boats. */
  flash: number;
  dark: number;
  /** Nothing moves by itself, for a visitor who asked for less motion. */
  still: boolean;
  gates: ReadonlyArray<Readonly<Gate>>;
  drops: ReadonlyArray<Readonly<Drop>>;
}>;
