import type {Duel, Side} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {FIRST_HOUR} from '#/features/duel/data/night-hours';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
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
  /** How cold it is at that stop. */
  degreesC?: number;
  title: string;
  detail: string;
  /** An instrument that stops here, in one kit or in both. */
  failed?: Readonly<{
    slug: string;
    sides: ReadonlyArray<Side>;
    /** What it would have brought from here on. */
    lost: number;
    /** Who was ahead before it stopped. */
    before: Side | 'nobody';
  }>;
  /** The answers of this stop were added up. */
  counted?: boolean;
  points: Readonly<Record<Side, number>>;
  /** The points at the end, if nothing else stops. */
  reach: Readonly<Record<Side, number>>;
}>;

type Points = NightBeat['points'];

/** Who gets more in the end, if nothing else stops. */
const aheadIn = ({mine, theirs}: Points): Side | 'nobody' =>
  mine === theirs ? 'nobody' : mine > theirs ? 'mine' : 'theirs';

const WAY_MS = 2400;
const ARRIVE_MS = 1900;
const FAIL_MS = 3200;
const COUNT_MS = 1100;

/** The time on the clock after so many hours. */
export const clockAt = (hour: number) =>
  `${String((FIRST_HOUR + Math.floor(hour)) % 24).padStart(2, '0')}:00`;

/** What the weather model gives for a stop, so many hours after the start. */
export const weatherAt = (place: TripSlug, stop: number, hour: number) => {
  const {degreesC, gustsMs} = TEST_NIGHTS[place].stops[stop]!;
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
  const hoped = (side: Side) =>
    nights[side].answers.reduce(
      (sum, {points: brought, lost}) => sum + brought + lost,
      0,
    );
  const reach = {mine: hoped('mine'), theirs: hoped('theirs')};
  return stops.flatMap((stop, index): Array<NightBeat> => {
    const {degreesC, gustMs} = weatherAt(place, index, hours[index]!);
    const here = {
      hour: hours[index]!,
      metres: stop.metres,
      stop: index,
      degreesC,
    };
    const arrive = {
      title: stop.name,
      detail: `${clockAt(here.hour)}, ${degreesC} °C, gusts of ${gustMs} m/s`,
    };
    const [before, hope] = [{...points}, {...reach}];
    const stopping = new Map<
      string,
      {reason: string; lost: number; sides: Array<Side>}
    >();
    for (const side of SIDES) {
      for (const {slug, stoppedAt, lost, reason = ''} of nights[side].answers) {
        if (stoppedAt !== index) continue;
        const known = stopping.get(slug);
        if (known) known.sides.push(side);
        else stopping.set(slug, {reason, lost, sides: [side]});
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
              reach: hope,
            },
          ]
        : []),
      {ms: ARRIVE_MS, ...here, ...arrive, points: before, reach: hope},
      ...[...stopping].map(([slug, {reason, lost, sides}]) => {
        const ahead = aheadIn(reach);
        for (const side of sides) reach[side] -= lost;
        return {
          ms: FAIL_MS,
          ...here,
          title: instrumentBySlug(slug)!.name,
          detail: reason,
          failed: {slug, sides, lost, before: ahead},
          points: before,
          reach: {...reach},
        };
      }),
      {
        ms: COUNT_MS,
        ...here,
        ...arrive,
        counted: true,
        points: {...points},
        reach: {...reach},
      },
    ];
  });
};

/** What a failure takes, and whether it turns the game. In the page's words. */
export const costOf = (
  {failed, reach}: Pick<NightBeat, 'failed' | 'reach'>,
  /** Who packed the other kit, at the start of a sentence. */
  rival: string,
) => {
  if (!failed) return '';
  const {lost, sides, before} = failed;
  if (lost === 0) return 'It had brought all its points.';
  const points = `${lost} ${lost === 1 ? 'point' : 'points'}.`;
  if (sides.length > 1) return `You both lose ${points}`;
  const loses = sides[0] === 'mine' ? 'You lose' : `${rival} loses`;
  const now = aheadIn(reach);
  const ahead =
    now === 'nobody'
      ? 'It is even now.'
      : `${now === 'mine' ? 'You are' : `${rival} is`} ${now === before ? 'still ahead' : 'ahead now'}.`;
  return `${loses} ${points} ${ahead}`;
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
