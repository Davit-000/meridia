import type {TripSlug} from '#/features/trips/data/trips';

import {useState} from 'react';

import {useTripForm} from '#/features/planner/hooks/use-trip-form';
import {usePlanner} from '#/features/planner/views/planner-provider';
import {TRIPS} from '#/features/trips/data/trips';
import {
  choosePlace,
  useChosenPlace,
  useStayAt,
} from '#/features/trips/hooks/use-chosen-place';
import {useConditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {hasFailed} from '#/integrations/query-client';

/** The trip that is asked for, its forecast, and the plan on the map. */
export const usePlannerScreen = () => {
  const {run: last, status, makePlan, clear} = usePlanner();
  const chosen = useChosenPlace();
  const [open, setOpen] = useState(false);
  const working = status === 'running';
  const workingAt = working ? last?.trip.place : undefined;
  useStayAt(workingAt);
  const place = TRIPS[workingAt ?? chosen];
  const {form, trip} = useTripForm({
    place: place.slug,
    onPlan: (next) => {
      setOpen(false);
      makePlan(next);
    },
    onInvalid: () => setOpen(true),
  });
  /** The last run, unless the visitor chose another path since. */
  const run = last?.trip.place === place.slug ? last : undefined;
  /** The run on the map: one at work, or one that ended with a plan. */
  const shown = run && (working || run.plan) ? run : undefined;
  const asked = shown?.trip ?? trip;
  const days = Number.isInteger(asked.days) && asked.days > 0 ? asked.days : 1;
  const forecast = useConditionsQuery(place.slug, days);

  return {
    form,
    trip,
    /** The fields of the trip are shown. */
    open,
    setOpen,
    choose: (next: TripSlug) => {
      // The map shows the new place, and not the plan for the last one.
      if (last && last.trip.place !== next) clear();
      choosePlace(next);
    },
    place,
    days,
    conditions: forecast.data,
    noForecast: hasFailed(forecast),
    readForecast: forecast.refetch,
    working,
    run,
    shown,
  };
};

export type PlannerScreen = ReturnType<typeof usePlannerScreen>;
