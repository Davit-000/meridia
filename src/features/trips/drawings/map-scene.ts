/** What the map shows of a trip. Every part of it comes from the page. */
export type MapScene = Readonly<{
  /** Where the AI's light is on the path, in metres walked. */
  light: number;
  /** The AI is at work, and the map follows its light. */
  following: boolean;
  /** Stops whose conditions are known. Fog lies over the rest of the way. */
  known: ReadonlySet<number>;
  /** A search went out from where the light is. */
  searching: boolean;
}>;
