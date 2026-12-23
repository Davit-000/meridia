import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect, useEffectEvent, useRef} from 'react';
import {useSelector} from '@tanstack/react-store';

import {
  briefFor,
  tripFormPresets,
} from '#/features/planner/forms/trip-form/trip-form.setup';
import {keepTrip, keptTrip} from '#/features/planner/utils/kept-trip';
import {useAppForm} from '#/integrations/form';

type UseTripFormOptions = Readonly<{
  onPlan: (trip: Trip) => void;
  /** Something is missing, so the visitor has to see the fields. */
  onInvalid: () => void;
}>;

/**
 * The trip that the next plan is for. Each path starts with a trip of its own,
 * so nobody has to fill anything in, and keeps what was typed for it.
 */
export const useTripForm = ({onPlan, onInvalid}: UseTripFormOptions) => {
  const form = useAppForm({
    ...tripFormPresets,
    onSubmit: ({value}) => onPlan(value),
    onSubmitInvalid: onInvalid,
  });
  const trip = useSelector(form.store, ({values}) => values);
  const typed = useRef(new Map<TripSlug, Trip>());

  const fillIn = (next: Trip) => {
    form.reset(next, {keepDefaultValues: true});
    keepTrip(next);
  };

  const takeKept = useEffectEvent(() => {
    const kept = keptTrip();
    if (kept) fillIn(kept);
  });
  // After the first render, which has to match what the server sent.
  useEffect(() => takeKept(), []);

  return {
    form,
    trip,
    choose: (place: TripSlug) => {
      typed.current.set(trip.place, trip);
      fillIn(typed.current.get(place) ?? briefFor(place));
    },
  };
};

export type TripFormApi = ReturnType<typeof useTripForm>['form'];
