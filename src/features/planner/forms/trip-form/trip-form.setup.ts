import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {formOptions} from '@tanstack/react-form';

import {TripSchema} from '#/features/planner/forms/trip-form/trip-form.schema';

const EMPTY_TRIP: Trip = {
  description: '',
  days: 2,
  budgetUsd: undefined,
  maxWeightGrams: undefined,
};

export const tripFormPresets = formOptions({
  defaultValues: EMPTY_TRIP,
  validators: {onSubmit: TripSchema},
});
