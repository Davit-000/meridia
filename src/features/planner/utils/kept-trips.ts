import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripSlug} from '#/features/trips/data/trips';

const KEY = 'meridian:trips';

type Trips = Partial<Record<TripSlug, Trip>>;

/** Lasts as long as the page, also where there is no storage. */
let trips: Trips | undefined;

const read = (): Trips => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Trips;
  } catch {
    return {};
  }
};

/** Keeps what was typed for each path, for the tab. */
export const keepTrip = (trip: Trip) => {
  trips = {...(trips ?? read()), [trip.place]: trip};
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trips));
  } catch {
    // Without storage, the trip lasts as long as the page.
  }
};

export const keptTrip = (place: TripSlug) => (trips ??= read())[place];
