// Finds the worst night of ten years on each path and writes it down. Run it by
// hand when a path or a limit changes: `node scripts/find-worst-nights.ts`. It
// takes about seven minutes, since Open-Meteo gives out only so much a minute.
// The site itself never asks for past weather.
import {writeFile} from 'node:fs/promises';
import {runnerImport} from 'vite';

import type * as Trips from '../src/features/trips/data/trips.ts';

import {INSTRUMENTS} from '../src/features/catalog/data/instruments.ts';
import {
  ARRIVAL_HOURS,
  FIRST_HOUR,
  HOURS_OUT,
} from '../src/features/duel/data/night-hours.ts';
import {findWorstNight} from '../src/features/duel/utils/find-worst-night.ts';

const [FROM, TO] = ['2016-01-01', '2025-12-31'];
/** Ten years of one place count as 261 of the 600 calls a minute. */
const PAUSE_MS = 32_000;

type Hours = Readonly<{
  time: ReadonlyArray<string>;
  temperature_2m: ReadonlyArray<number>;
  wind_gusts_10m: ReadonlyArray<number>;
}>;

const {
  module: {TRIPS, worldPlaceOf},
} = await runnerImport<typeof Trips>('./src/features/trips/data/trips.ts', {
  configFile: false,
  resolve: {tsconfigPaths: true},
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const hoursAt = async (
  place: Readonly<{lat: number; lon: number}>,
  height: number,
): Promise<Hours> => {
  const search = new URLSearchParams({
    latitude: place.lat.toFixed(4),
    longitude: place.lon.toFixed(4),
    elevation: String(height),
    start_date: FROM,
    end_date: TO,
    hourly: 'temperature_2m,wind_gusts_10m',
    wind_speed_unit: 'ms',
    timezone: 'auto',
  });
  for (let tries = 0; ; tries += 1) {
    const response = await fetch(
      `https://archive-api.open-meteo.com/v1/archive?${search}`,
    );
    if (response.ok) {
      return ((await response.json()) as {hourly: Hours}).hourly;
    }
    if (tries > 5) throw new Error(`Open-Meteo answered ${response.status}`);
    await wait(60_000);
  }
};

const worst: Record<string, unknown> = {};
for (const trip of Object.values(TRIPS)) {
  const stops: Array<Hours> = [];
  for (const stop of trip.stops) {
    stops.push(await hoursAt(worldPlaceOf(trip, stop), stop.height));
    await wait(PAUSE_MS);
  }
  const hours = ARRIVAL_HOURS[trip.stops.length]!;
  const nights = [];
  for (
    let from = FIRST_HOUR;
    from + HOURS_OUT < stops[0]!.time.length;
    from += 24
  ) {
    nights.push({
      from,
      arrivalsC: stops.map(
        ({temperature_2m}, index) => temperature_2m[from + hours[index]!]!,
      ),
    });
  }
  const night = findWorstNight(nights, INSTRUMENTS)!;
  const during = (values: ReadonlyArray<number>) =>
    values.slice(night.from, night.from + HOURS_OUT + 1);
  worst[trip.slug] = {
    date: stops[0]!.time[night.from]!.slice(0, 10),
    outOf: nights.length,
    stops: stops.map(({temperature_2m, wind_gusts_10m}) => ({
      degreesC: during(temperature_2m),
      gustsMs: during(wind_gusts_10m),
    })),
  };
  console.log(trip.name, worst[trip.slug]);
}

await writeFile(
  'src/features/duel/data/worst-nights.ts',
  `import type {TripSlug} from '#/features/trips/data/trips';

/**
 * Written by scripts/find-worst-nights.ts. Weather data by Open-Meteo.com,
 * CC BY 4.0, from ERA5, ERA5-Land and the IFS of ECMWF. A weather model worked
 * these values out afterwards. Nobody measured them on the path.
 */
export type WorstNight = Readonly<{
  /** The day on which it begins. */
  date: string;
  /** The number of nights it was chosen from. */
  outOf: number;
  /** For each stop, one value for each hour from the first on. */
  stops: ReadonlyArray<
    Readonly<{
      degreesC: ReadonlyArray<number>;
      gustsMs: ReadonlyArray<number>;
    }>
  >;
}>;

export const WORST_NIGHTS: Readonly<Record<TripSlug, WorstNight>> = ${JSON.stringify(worst, null, 2)};
`,
);
