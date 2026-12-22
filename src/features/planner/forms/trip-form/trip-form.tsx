import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {useEffect} from 'react';
import {SparklesIcon, SquareIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {FieldGroup} from '#/components/ui/field';
import {EXAMPLE_TRIPS} from '#/features/planner/data/example-trips';
import {tripFormPresets} from '#/features/planner/forms/trip-form/trip-form.setup';
import {keepTrip, keptTrip} from '#/features/planner/utils/kept-trip';
import {useAppForm} from '#/integrations/form';

type TripFormProps = Readonly<{
  /** The plan waits for the visitor to connect an AI. */
  waiting: boolean;
  onPlan: (trip: Trip) => void;
  onStop: () => void;
}>;

export const TripForm: FC<TripFormProps> = ({waiting, onPlan, onStop}) => {
  const form = useAppForm({
    ...tripFormPresets,
    onSubmit: ({value}) => onPlan(value),
  });

  // After the first render, which has to match what the server sent.
  useEffect(() => {
    const kept = keptTrip();
    if (kept) form.reset(kept, {keepDefaultValues: true});
  }, [form]);

  const fillIn = (trip: Trip) => {
    form.reset(trip, {keepDefaultValues: true});
    keepTrip(trip);
  };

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
              placeholder="Three days on a windy ridge. We need the wind, our height and a storm warning."
              maxLength={800}
            />
          )}
        </form.AppField>
        <div
          role="group"
          aria-label="Example trips"
          className="flex flex-wrap items-center gap-2"
        >
          <Text variant="small">Or take one of ours:</Text>
          {EXAMPLE_TRIPS.map(({name, trip}) => (
            <Button
              key={name}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillIn(trip)}
            >
              {name}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-3 items-start gap-3 @md:gap-5">
          <form.AppField name="days">
            {(field) => <field.NumberField label="Length" unit="days" />}
          </form.AppField>
          <form.AppField name="budgetUsd">
            {(field) => (
              <field.NumberField label="Budget" unit="USD" placeholder="Any" />
            )}
          </form.AppField>
          <form.AppField name="maxWeightGrams">
            {(field) => (
              <field.NumberField
                label="Weight limit"
                unit="g"
                placeholder="Any"
              />
            )}
          </form.AppField>
        </div>
        <div>
          {waiting ? (
            <Button
              type="button"
              size="lg"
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
            <Button type="submit" size="lg">
              <SparklesIcon data-icon="inline-start" />
              Plan my kit
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
};
