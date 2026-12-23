import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {TripStop} from '#/features/trips/utils/trip-stops';

/** The height, slope and weather of a stop, in one line. */
export const stopFacts = (
  stop: TripStop,
  weather?: TripConditions['stops'][number],
) =>
  [
    `${stop.height} m`,
    stop.slope > 0 ? `${stop.slope}° steep` : null,
    weather ? `down to ${weather.coldestC} °C` : null,
    weather ? `gusts of ${weather.gustMs} m/s` : null,
  ]
    .filter(Boolean)
    .join(', ');
