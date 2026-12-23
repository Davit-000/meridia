import type {Instrument} from '#/features/catalog/data/instruments';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {TripStop} from '#/features/trips/utils/trip-stops';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {formatUnit} from '#/utils/format';

/** What the shop found out about one instrument on one trip. */
export type InstrumentCheck = Readonly<{
  fits: boolean;
  /** Where the trip asks most of it. */
  stop: TripStop;
  text: string;
}>;

const most = <T>(items: ReadonlyArray<T>, value: (item: T) => number) =>
  items.reduce((a, b) => (value(b) > value(a) ? b : a));

type Weather = TripConditions['stops'][number] & Readonly<{stop: TripStop}>;

/** Of stops with the same weather, the higher one says more. */
const mostOf = (
  weather: ReadonlyArray<Weather>,
  value: (at: Weather) => number,
) => most(weather, (at) => value(at) + at.stop.height / 1e6);

/** Where on the path an instrument is used, when its reading belongs to a place. */
export const placeOfUse = (
  {measure}: Instrument,
  stops: ReadonlyArray<TripStop>,
): TripStop | undefined => {
  switch (measure.quantity) {
    case 'Elevation':
    case 'Air pressure':
    case 'Wind speed':
    case 'Bearing':
      return stops.find(({kind}) => kind === 'highest');
    case 'Slope angle':
      return stops.find(({kind}) => kind === 'steepest');
    case 'Water level':
      return stops.findLast(({onShore}) => onShore);
    case 'Water temperature':
    case 'Water clarity':
      return stops.findLast(({atWater}) => atWater);
    default:
      return undefined;
  }
};

/**
 * Compares the published limits of an instrument with the path, its forecast
 * and its tide. Null when there is nothing to compare it with.
 */
export const checkFor = (
  instrument: Instrument,
  stops: ReadonlyArray<TripStop>,
  conditions: TripConditions | null,
): InstrumentCheck | null => {
  const {measure, operatingC} = instrument;
  const used = placeOfUse(instrument, stops);
  if (measure.quantity === 'Water level' && !used) {
    return {
      fits: false,
      stop: stops[0]!,
      text: 'There is no tide on this trip.',
    };
  }

  const weather = stops.flatMap((stop, index) => {
    const given = conditions?.stops[index];
    return given ? [{...given, stop}] : [];
  });
  // Without a place of its own, an instrument has to work all the way.
  const there = weather.filter(({stop}) => !used || stop === used);
  const [coldest, hottest] = operatingC;
  const cold = there.length
    ? mostOf(there, ({coldestC}) => -coldestC)
    : undefined;
  const hot = there.length
    ? mostOf(there, ({warmestC}) => warmestC)
    : undefined;
  if (cold && cold.coldestC < coldest) {
    return {
      fits: false,
      stop: cold.stop,
      text: `It works from ${coldest} °C. ${cold.stop.name} gets down to ${cold.coldestC} °C.`,
    };
  }
  if (hot && hot.warmestC > hottest) {
    return {
      fits: false,
      stop: hot.stop,
      text: `It works up to ${hottest} °C. ${hot.stop.name} gets up to ${hot.warmestC} °C.`,
    };
  }

  /** The most that the trip asks of its scale, where that is known. */
  const asked = (value: number, text: string): InstrumentCheck => ({
    fits: value <= measure.max,
    stop: used ?? stops[0]!,
    text: `It reads up to ${formatUnit(measure.max, measure.unit)}. ${text}`,
  });
  const sea = used?.onShore ? conditions?.sea : undefined;
  if (used && measure.quantity === 'Elevation') {
    return asked(used.height, `${used.name} is at ${used.height} m.`);
  }
  if (used && measure.quantity === 'Slope angle') {
    return asked(used.slope, `${used.name} rises at ${used.slope}°.`);
  }
  if (cold && measure.quantity === 'Wind speed') {
    return asked(
      cold.gustMs,
      `${cold.stop.name} gets gusts of ${cold.gustMs} m/s.`,
    );
  }
  if (used && sea && measure.quantity === 'Water level') {
    const range = Math.round((sea.highM - sea.lowM) * 10) / 10;
    return asked(range, `The tide at ${used.name} moves by ${range} m.`);
  }
  if (sea && measure.quantity === 'Water temperature') {
    return asked(sea.warmestC, `The sea has ${sea.warmestC} °C.`);
  }
  return cold
    ? {
        fits: true,
        stop: cold.stop,
        text: `It works from ${coldest} °C. ${cold.stop.name} gets down to ${cold.coldestC} °C.`,
      }
    : null;
};

/** Whether an instrument can work on a trip. Null where nobody knows. */
export type FitCheck = (
  slug: string,
) => Pick<InstrumentCheck, 'fits' | 'text'> | null;

/** The check of one trip in its conditions, for any instrument by its slug. */
export const fitCheckOf =
  (
    {stops}: Pick<RealTrip, 'stops'>,
    conditions: TripConditions | null,
  ): FitCheck =>
  (slug) => {
    const instrument = instrumentBySlug(slug);
    return instrument ? checkFor(instrument, stops, conditions) : null;
  };
