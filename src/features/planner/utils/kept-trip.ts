import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

const KEY = 'meridian:trip';

/** Keeps what was typed for the tab, since turning the script on loads the page again. */
export const keepTrip = (trip: Trip) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trip));
  } catch {
    // Without storage, the trip lasts as long as the page.
  }
};

/** A trip still being typed is no valid one yet, so only its form is checked. */
export const keptTrip = (): Trip | null => {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return kept && typeof kept === 'object' && 'description' in kept
      ? ({...kept} as Trip)
      : null;
  } catch {
    return null;
  }
};
