/** What the harbour shows. The numbers run from 0 to 1. */
export type HarbourScene = Readonly<{
  /** How far the boat is off the line on which both lights stand. */
  shift: number;
  /** How bright the second person's light is. */
  second: number;
  /** How far the lit way in reaches from the lights to the boat. */
  clear: number;
  fog: number;
}>;

/** Nobody has the link open yet: the second light is dark, in the fog. */
export const UNOPENED: HarbourScene = {shift: 1, second: 0, clear: 0, fog: 0.8};
/** The second light burns, and stands beside the first one. */
export const OPENED: HarbourScene = {shift: 1, second: 1, clear: 0, fog: 0};
export const IN_LINE: HarbourScene = {shift: 0, second: 1, clear: 1, fog: 0};
/** Refused, expired, withdrawn or failed. */
export const CLOSED: HarbourScene = {shift: 1, second: 0, clear: 0, fog: 1};

export type HarbourPlaces = Readonly<{
  /** Where the sea begins, from the top. */
  horizon: number;
  first: Readonly<{x: number; y: number}>;
  second: Readonly<{x: number; y: number}>;
}>;

/**
 * Where the lights stand, in parts of the height, from the middle and the top.
 * The nearer one moves more as the boat steers, as in a real harbour.
 */
export const placesOf = (
  shift: number,
  horizon: number,
  aspect: number,
): HarbourPlaces => {
  const room = Math.min(0.2, aspect * 0.34);
  return {
    horizon,
    first: {x: -shift * room * 0.62, y: horizon - 0.05},
    second: {x: shift * room, y: horizon - 0.2},
  };
};

const PERIOD_MS = 4000;

/**
 * The rhythm of both lights, from the clock. Two devices with the right time
 * so flash together, without a word between them.
 */
export const flashAt = (now: number) => {
  const phase = (now % PERIOD_MS) / PERIOD_MS;
  return 0.72 + 0.28 * Math.max(0, Math.sin(phase * 2 * Math.PI)) ** 0.6;
};

/** One step from `from` towards `to`, the same however often it is drawn. */
export const easeScene = (
  from: HarbourScene,
  to: HarbourScene,
  ms: number,
): HarbourScene => {
  const towards = (a: number, b: number, halfLife: number) =>
    b + (a - b) * 0.5 ** (ms / halfLife);
  const shift = towards(from.shift, to.shift, 170);
  return {
    shift,
    second: towards(from.second, to.second, 220),
    fog: towards(from.fog, to.fog, 420),
    // The way in lights up only once the lights stand in line.
    clear: towards(from.clear, shift < 0.06 ? to.clear : 0, 420),
  };
};
