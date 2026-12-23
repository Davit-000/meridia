import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect, useEffectEvent} from 'react';
import {SparklesIcon, SquareIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from '#/components/ui/field';
import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {
  briefFor,
  tripFormPresets,
} from '#/features/planner/forms/trip-form/trip-form.setup';
import {keepTrip, keptTrip} from '#/features/planner/utils/kept-trip';
import {TRIPS, TRIP_SLUGS} from '#/features/trips/data/trips';
import {useAppForm} from '#/integrations/form';

type TripFormProps = Readonly<{
  /** The plan waits for the visitor to connect an AI. */
  waiting: boolean;
  /** The map shows the trip that is chosen, and its days. */
  onChoose: (trip: Pick<Trip, 'place' | 'days'>) => void;
  onPlan: (trip: Trip) => void;
  onStop: () => void;
}>;

export const TripForm: FC<TripFormProps> = ({
  waiting,
  onChoose,
  onPlan,
  onStop,
}) => {
  const form = useAppForm({
    ...tripFormPresets,
    onSubmit: ({value}) => onPlan(value),
  });

  const fillIn = (trip: Trip) => {
    form.reset(trip, {keepDefaultValues: true});
    keepTrip(trip);
    onChoose(trip);
  };

  const takeKept = useEffectEvent(() => {
    const kept = keptTrip();
    if (kept) fillIn(kept);
  });
  // After the first render, which has to match what the server sent.
  useEffect(() => takeKept(), []);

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
        <form.Subscribe selector={({values}) => values.place}>
          {(place) => (
            <FieldSet className="gap-2">
              <FieldLegend variant="label">Choose a real path</FieldLegend>
              <ToggleGroup
                type="single"
                variant="outline"
                size="default"
                spacing={2}
                value={place}
                onValueChange={(next) => {
                  // Empty when the chosen one is pressed again.
                  if (next) fillIn(briefFor(next as TripSlug));
                }}
                className="flex-wrap"
              >
                {TRIP_SLUGS.map((slug) => (
                  <ToggleGroupItem key={slug} value={slug}>
                    {TRIPS[slug].name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>{TRIPS[place].region}</FieldDescription>
            </FieldSet>
          )}
        </form.Subscribe>
        <form.AppField name="description">
          {(field) => (
            <field.TextareaField
              label="What do you need to find out there?"
              maxLength={800}
            />
          )}
        </form.AppField>
        <div className="grid grid-cols-3 items-start gap-3 @md:gap-5">
          <form.AppField
            name="days"
            listeners={{
              onChange: ({value}) =>
                onChoose({place: form.state.values.place, days: value}),
            }}
          >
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
