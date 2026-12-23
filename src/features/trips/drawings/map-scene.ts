/** What the map shows of a trip. Every part of it comes from the page. */
export type MapScene = Readonly<{
  /** Where the AI's light is on the path, in metres walked. */
  light: number;
  /** Milliseconds that it takes to get there. 0 is as quick as can be followed. */
  paceMs: number;
  /** The light stands for the AI, and has its colour. */
  byAi: boolean;
  /** The AI is at work, and the map follows its light. */
  following: boolean;
  /** The light walks by itself, and the map goes along. */
  near: boolean;
  /** The map may move by itself. */
  moving: boolean;
  /** Stops whose conditions are known. Fog lies over the rest of the way. */
  known: ReadonlySet<number>;
  /** A search went out from where the light is. */
  searching: boolean;
  /** A second light goes beside the first one. */
  rival?: boolean;
  /** In a past night, the height in metres above which it freezes. */
  freezingAbove?: number;
}>;
