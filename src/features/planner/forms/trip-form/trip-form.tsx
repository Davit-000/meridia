import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {SparklesIcon, SquareIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {FieldGroup} from '#/components/ui/field';
import {tripFormPresets} from '#/features/planner/forms/trip-form/trip-form.setup';
import {useAppForm} from '#/integrations/form';

type TripFormProps = Readonly<{
  planning: boolean;
  onPlan: (trip: Trip) => void;
  onStop: () => void;
}>;

export const TripForm: FC<TripFormProps> = ({planning, onPlan, onStop}) => {
  const form = useAppForm({
    ...tripFormPresets,
    onSubmit: ({value}) => onPlan(value),
  });

  return (
    <form
      className="@container"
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
              maxLength={800}
            />
          )}
        </form.AppField>
        <div className="grid items-start gap-5 @md:grid-cols-3">
          <form.AppField name="days">
            {(field) => <field.NumberField label="Length" unit="days" />}
          </form.AppField>
          <form.AppField name="budgetUsd">
            {(field) => (
              <field.NumberField
                label="Budget"
                unit="USD"
                placeholder="No limit"
              />
            )}
          </form.AppField>
          <form.AppField name="maxWeightGrams">
            {(field) => (
              <field.NumberField
                label="Weight limit"
                unit="g"
                placeholder="No limit"
              />
            )}
          </form.AppField>
        </div>
        <div>
          {planning ? (
            <Button
              type="button"
              onClick={(event) => {
                // React turns this into the submit button before the click is
                // over, which would then plan again.
                event.preventDefault();
                onStop();
              }}
            >
              <SquareIcon data-icon="inline-start" />
              Stop
            </Button>
          ) : (
            <Button type="submit">
              <SparklesIcon data-icon="inline-start" />
              Plan my kit
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
};
