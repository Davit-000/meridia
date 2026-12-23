import {z} from 'zod';

const numbers = z.array(z.number().nullable());

/** What Open-Meteo sends for one place. */
export const ForecastSchema = z.object({
  daily: z.object({
    temperature_2m_min: numbers,
    temperature_2m_max: numbers,
    wind_gusts_10m_max: numbers,
    precipitation_sum: numbers,
  }),
});

export const SeaSchema = z.object({
  hourly: z.object({
    sea_level_height_msl: numbers,
    sea_surface_temperature: numbers,
  }),
});

/** The forecast at one stop, over the days of the trip. */
export type StopWeather = Readonly<{
  coldestC: number;
  warmestC: number;
  gustMs: number;
  rainMm: number;
}>;

export type TripConditions = Readonly<{
  /** One for each stop, in their order. */
  stops: ReadonlyArray<StopWeather>;
  sea?: Readonly<{
    lowM: number;
    highM: number;
    coldestC: number;
    warmestC: number;
  }>;
}>;
