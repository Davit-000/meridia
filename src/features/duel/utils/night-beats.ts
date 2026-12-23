import type {Duel, Side} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {FIRST_HOUR} from '#/features/duel/data/night-hours';
import {WORST_NIGHTS} from '#/features/duel/data/worst-nights';
import {arrivalsOn, tryKit} from '#/features/duel/utils/duel-rules';
import {TRIPS} from '#/features/trips/data/trips';

const SIDES = ['mine', 'theirs'] as const;

/** One thing that happens in the night: a way, a stop, a failure or a count. */
export type NightBeat = Readonly<{
  ms: number;
  /** Hours since the kits set off, and metres walked, at the end of the beat. */
  hour: number;
  metres: number;
  /** The stop that the kits are at. Missing on the way. */
  stop?: number;
  title: string;
  detail: string;
  /** An instrument that stops here, in one kit or in both. */
  failed?: Readonly<{slug: string; sides: ReadonlyArray<Side>}>;
  /** The answers of this stop were added up. */
  counted?: boolean;
  points: Readonly<Record<Side, number>>;
}>;

const WAY_MS = 2400;
const ARRIVE_MS = 1900;
const FAIL_MS = 1900;
const COUNT_MS = 1100;

/** The time on the clock after so many hours. */
export const clockAt = (hour: number) =>
  `${String((FIRST_HOUR + Math.floor(hour)) % 24).padStart(2, '0')}:00`;

/** What the weather model gives for a stop, so many hours after the start. */
export const weatherAt = (place: TripSlug, stop: number, hour: number) => {
  const {degreesC, gustsMs} = WORST_NIGHTS[place].stops[stop]!;
  return {degreesC: degreesC[hour]!, gustMs: gustsMs[hour]!};
};

/** How a night goes for both kits. Every beat of it follows from the rules. */
export const nightBeats = ({
  place,
  ...kits
}: Duel): ReadonlyArray<NightBeat> => {
  const {stops} = TRIPS[place];
  const hours = arrivalsOn(place);
  const nights = {
    mine: tryKit(place, kits.mine),
    theirs: tryKit(place, kits.theirs),
  };
  const points = {mine: 0, theirs: 0};
  return stops.flatMap((stop, index): Array<NightBeat> => {
    const {degreesC, gustMs} = weatherAt(place, index, hours[index]!);
    const here = {hour: hours[index]!, metres: stop.metres, stop: index};
    const arrive = {
      title: stop.name,
      detail: `${clockAt(here.hour)}, ${degreesC} °C, gusts of ${gustMs} m/s`,
    };
    const before = {...points};
    const stopping = new Map<string, {reason: string; sides: Array<Side>}>();
    for (const side of SIDES) {
      for (const {slug, stoppedAt, reason = ''} of nights[side].answers) {
        if (stoppedAt !== index) continue;
        const known = stopping.get(slug);
        if (known) known.sides.push(side);
        else stopping.set(slug, {reason, sides: [side]});
      }
      points[side] += nights[side].answers.reduce(
        (sum, {atStops}) => sum + atStops[index]!,
        0,
      );
    }
    return [
      ...(index > 0
        ? [
            {
              ms: WAY_MS,
              hour: here.hour,
              metres: here.metres,
              title: `On the way to ${stop.name.replace(/^The /, 'the ')}`,
              detail: '',
              points: before,
            },
          ]
        : []),
      {ms: ARRIVE_MS, ...here, ...arrive, points: before},
      ...[...stopping].map(([slug, {reason, sides}]) => ({
        ms: FAIL_MS,
        ...here,
        title: instrumentBySlug(slug)!.name,
        detail: reason,
        failed: {slug, sides},
        points: before,
      })),
      {
        ms: COUNT_MS,
        ...here,
        ...arrive,
        counted: true,
        points: {...points},
      },
    ];
  });
};

/** Where the air gets colder with height as it usually does, in °C a metre. */
const USUAL_LAPSE = -0.0065;

/**
 * The height above which it freezes at that hour, from the lowest and the
 * highest stop. The map is white from there on.
 */
export const freezingHeight = (place: TripSlug, hour: number) => {
  const {stops} = TRIPS[place];
  const heights = stops.map(({height}) => height);
  const low = heights.indexOf(Math.min(...heights));
  const high = heights.indexOf(Math.max(...heights));
  const cold = weatherAt(place, low, hour).degreesC;
  const lapse =
    (weatherAt(place, high, hour).degreesC - cold) /
    (heights[high]! - heights[low]!);
  return heights[low]! - cold / (lapse < 0 ? lapse : USUAL_LAPSE);
};
