import type {RealTrip} from '#/features/trips/data/trips';

/** One piece of the walk: on the way to a stop, at it, or a look at the whole. */
export type WalkBeat = Readonly<{
  /** Where the light goes, in metres walked. */
  metres: number;
  ms: number;
  /** The stop that the light is at. Missing on the way. */
  at?: number;
  /** The map goes along with the light. Otherwise it shows the whole path. */
  near: boolean;
}>;

const LOOK_MS = 2600;
const STAY_MS = 3400;
const END_MS = 5000;
const SHORTEST_WAY_MS = 1500;
const WHOLE_WAY_MS = 5200;

/** The walk from the first stop to the last. It is the same length each time. */
export const walkBeats = ({
  stops,
  path,
}: Pick<RealTrip, 'stops' | 'path'>): ReadonlyArray<WalkBeat> => {
  const length = path.at(-1)![2];
  const last = stops.at(-1)!;
  return [
    {metres: 0, ms: LOOK_MS, near: false},
    ...stops.flatMap((stop, index): Array<WalkBeat> => {
      const {metres} = stop;
      const before = stops[index - 1];
      const there = {metres, ms: STAY_MS, at: index, near: true};
      if (!before) return [there];
      const share = (metres - before.metres) / length;
      const ms = Math.round(SHORTEST_WAY_MS + WHOLE_WAY_MS * share);
      return [{metres, ms, near: true}, there];
    }),
    {metres: last.metres, ms: END_MS, near: false},
  ];
};

/** After this many times along the path, the light rests. */
const ROUNDS = 2;

type WalkPlace = Readonly<{beat: number; round: number}>;

/** What comes after a beat, or nothing once the light may rest. */
export const goOn = (
  beats: ReadonlyArray<WalkBeat>,
  {beat, round}: WalkPlace,
): WalkPlace | undefined => {
  if (beat < beats.length - 1) return {beat: beat + 1, round};
  return round < ROUNDS - 1 ? {beat: 0, round: round + 1} : undefined;
};

/** Where the light is after a share of its way. It sets off and stops gently. */
export const onTheWay = (from: number, to: number, share: number) => {
  const done = Math.min(1, Math.max(0, share));
  return from + (to - from) * done * done * (3 - 2 * done);
};

/** Where the walk goes on after the visitor left the light somewhere. */
export const beatAfter = (beats: ReadonlyArray<WalkBeat>, metres: number) => {
  const next = beats.findIndex((beat) => beat.metres > metres);
  return next === -1 ? 0 : next;
};
