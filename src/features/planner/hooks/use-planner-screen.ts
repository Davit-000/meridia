import type {TripSlug} from '#/features/trips/data/trips';

import {useState} from 'react';

import {useTripForm} from '#/features/planner/hooks/use-trip-form';
import {usePlanner} from '#/features/planner/views/planner-provider';
import {TRIPS} from '#/features/trips/data/trips';
import {useConditionsQuery} from '#/features/trips/queries/use-conditions-query';

/** The trip that is asked for, its forecast, and the plan on the map. */
export const usePlannerScreen = (
  /** A path that is given, in place of the one that the visitor chose. */
  given?: TripSlug,
) => {
  const {run, status, makePlan, clear} = usePlanner();
  const [open, setOpen] = useState(false);
  const {form, trip, choose} = useTripForm({
    onPlan: (next) => {
      setOpen(false);
      makePlan(next);
    },
    onInvalid: () => setOpen(true),
  });
  const working = status === 'running';
  /** The run on the map: one at work, or one that ended with a plan. */
  const shown = run && (working || run.plan) ? run : undefined;
  const asked = shown?.trip ?? trip;
  const days = Number.isInteger(asked.days) && asked.days > 0 ? asked.days : 1;
  const place = TRIPS[given ?? asked.place];
  const {data: conditions, isError} = useConditionsQuery(place.slug, days);

  return {
    form,
    trip,
    /** The fields of the trip are shown. */
    open,
    setOpen,
    choose: (next: TripSlug) => {
      // The map shows the new place, and not the plan for the last one.
      if (run && run.trip.place !== next) clear();
      choose(next);
    },
    place,
    days,
    conditions,
    noForecast: isError,
    working,
    shown,
  };
};

export type PlannerScreen = ReturnType<typeof usePlannerScreen>;
