import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripSlug} from '#/features/trips/data/trips';

import {formOptions} from '@tanstack/react-form';

import {TripSchema} from '#/features/planner/forms/trip-form/trip-form.schema';
import {keepTrip} from '#/features/planner/utils/kept-trips';
import {TRIPS} from '#/features/trips/data/trips';

/** What the form starts with for a place. */
export const briefFor = (place: TripSlug): Trip => ({
  budgetUsd: undefined,
  maxWeightGrams: undefined,
  ...TRIPS[place].brief,
  place,
});

export const tripFormPresets = formOptions({
  defaultValues: briefFor('aragats'),
  validators: {onSubmit: TripSchema},
  listeners: {onChange: ({formApi}) => keepTrip(formApi.state.values)},
});
