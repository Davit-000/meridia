import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripSlug} from '#/features/trips/data/trips';

import {useEffectEvent, useLayoutEffect, useState} from 'react';
import {useHydrated} from '@tanstack/react-router';
import {useSelector} from '@tanstack/react-store';

import {
  briefFor,
  tripFormPresets,
} from '#/features/planner/forms/trip-form/trip-form.setup';
import {keptTrip} from '#/features/planner/utils/kept-trips';
import {useAppForm} from '#/integrations/form';

type UseTripFormOptions = Readonly<{
  /** The path that the visitor chose. */
  place: TripSlug;
  onPlan: (trip: Trip) => void;
  /** Something is missing, so the visitor has to see the fields. */
  onInvalid: () => void;
}>;

const tripFor = (place: TripSlug) => keptTrip(place) ?? briefFor(place);

/**
 * The trip that the next plan is for. Each path starts with a trip of its own,
 * so nobody has to fill anything in, and keeps what was typed for it.
 */
export const useTripForm = ({place, onPlan, onInvalid}: UseTripFormOptions) => {
  // The server knows of nothing typed, and the first render has to match it.
  const hydrated = useHydrated();
  const [defaultValues] = useState(() =>
    hydrated ? tripFor(place) : briefFor(place),
  );
  const form = useAppForm({
    ...tripFormPresets,
    defaultValues,
    onSubmit: ({value}) => onPlan(value),
    onSubmitInvalid: onInvalid,
  });
  const typed = useSelector(form.store, ({values}) => values);

  const fillIn = useEffectEvent(() =>
    form.reset(tripFor(place), {keepDefaultValues: true}),
  );
  // Before the browser paints, so that no path is seen with another one's trip.
  useLayoutEffect(() => fillIn(), [place]);

  return {form, trip: typed.place === place ? typed : tripFor(place)};
};

export type TripFormApi = ReturnType<typeof useTripForm>['form'];
