import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {Button} from '#/components/ui/button';
import {FieldGroup} from '#/components/ui/field';
import {TripSchema} from '#/features/planner/forms/trip-form/trip-form.schema';
import {useAppForm} from '#/integrations/form';

const EMPTY_TRIP: Trip = {
  description: '',
  days: 2,
  budgetUsd: undefined,
  maxWeightGrams: undefined,
};

type TripFormProps = Readonly<{
  planning: boolean;
  onPlan: (trip: Trip) => void;
  onStop: () => void;
}>;

export const TripForm: FC<TripFormProps> = ({planning, onPlan, onStop}) => {
  const form = useAppForm({
    defaultValues: EMPTY_TRIP,
    validators: {onSubmit: TripSchema},
    onSubmit: ({value}) => onPlan(value),
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup className="gap-5">
        <form.AppField name="description">
          {(field) => (
            <field.TextareaField
              label="Where are you going, and what do you need to find out?"
              placeholder="Two of us are surveying tide pools on a rocky coast. We need temperature, clarity and the tide at each sample."
              rows={4}
              maxLength={800}
            />
          )}
        </form.AppField>
        <div className="grid items-start gap-5 sm:grid-cols-3">
          <form.AppField name="days">
            {(field) => <field.NumberField label="Days" />}
          </form.AppField>
          <form.AppField name="budgetUsd">
            {(field) => (
              <field.NumberField label="Budget, $" placeholder="No limit" />
            )}
          </form.AppField>
          <form.AppField name="maxWeightGrams">
            {(field) => (
              <field.NumberField label="Weight, g" placeholder="No limit" />
            )}
          </form.AppField>
        </div>
        <div>
          {planning ? (
            <Button type="button" onClick={onStop}>
              Stop
            </Button>
          ) : (
            <Button type="submit">Plan my kit</Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
};
