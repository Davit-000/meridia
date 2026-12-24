import type {
  StopWeather,
  TripConditions,
} from '#/features/trips/schemas/conditions-schema';
import type {RealTrip} from '#/features/trips/data/trips';

import {z} from 'zod';

import {worldPlaceOf} from '#/features/trips/data/trips';
import {
  ForecastSchema,
  SeaSchema,
} from '#/features/trips/schemas/conditions-schema';

/** Open-Meteo looks this many days ahead. */
const LONGEST_FORECAST = 14;

/** Longer than a slow line needs. After that the page goes on without it. */
const PATIENCE_MS = 8000;

const known = (values: ReadonlyArray<number | null>) =>
  values.filter((value) => value !== null);
const lowest = (values: ReadonlyArray<number | null>) =>
  Math.round(Math.min(...known(values)));
const highest = (values: ReadonlyArray<number | null>) =>
  Math.round(Math.max(...known(values)));
const tenths = (value: number) => Math.round(value * 10) / 10;

const ask = async (address: string, search: Record<string, string>) => {
  const response = await fetch(`${address}?${new URLSearchParams(search)}`, {
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  return (await response.json()) as unknown;
};

const weatherOf = ({daily}: z.infer<typeof ForecastSchema>): StopWeather => ({
  coldestC: lowest(daily.temperature_2m_min),
  warmestC: highest(daily.temperature_2m_max),
  gustMs: highest(daily.wind_gusts_10m_max),
  rainMm: Math.round(
    known(daily.precipitation_sum).reduce((sum, value) => sum + value, 0),
  ),
});

const seaOf = ({hourly}: z.infer<typeof SeaSchema>) => {
  const level = known(hourly.sea_level_height_msl);
  if (level.length === 0) return undefined;
  return {
    lowM: tenths(Math.min(...level)),
    highM: tenths(Math.max(...level)),
    coldestC: lowest(hourly.sea_surface_temperature),
    warmestC: highest(hourly.sea_surface_temperature),
  };
};

/**
 * The forecast at each stop from today on, and the tide. The browser asks
 * Open-Meteo for it: the places are ours, so it says nothing of the visitor.
 */
export const readConditions = async (
  trip: RealTrip,
  days: number,
): Promise<TripConditions> => {
  const places = trip.stops.map((stop) => worldPlaceOf(trip, stop));
  const ahead = String(Math.min(days, LONGEST_FORECAST));
  const [forecast, sea] = await Promise.all([
    ask('https://api.open-meteo.com/v1/forecast', {
      latitude: places.map(({lat}) => lat.toFixed(4)).join(','),
      longitude: places.map(({lon}) => lon.toFixed(4)).join(','),
      elevation: trip.stops.map(({height}) => height).join(','),
      daily:
        'temperature_2m_min,temperature_2m_max,wind_gusts_10m_max,precipitation_sum',
      wind_speed_unit: 'ms',
      timezone: 'auto',
      forecast_days: ahead,
    }),
    trip.sea
      ? ask('https://marine-api.open-meteo.com/v1/marine', {
          latitude: String(trip.sea.lat),
          longitude: String(trip.sea.lon),
          hourly: 'sea_level_height_msl,sea_surface_temperature',
          timezone: 'auto',
          forecast_days: String(Math.min(days, 7)),
        }).catch(() => null)
      : null,
  ]);
  const tide = SeaSchema.safeParse(sea).data;
  return {
    stops: z.array(ForecastSchema).parse(forecast).map(weatherOf),
    ...(tide && {sea: seaOf(tide)}),
  };
};
