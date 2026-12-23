import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {TripFormApi} from '#/features/planner/hooks/use-trip-form';

import {useEffect, useId, useRef} from 'react';
import {ChevronDownIcon, SparklesIcon, SquareIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {FieldGroup} from '#/components/ui/field';
import {TripLine} from '#/features/planner/views/trip-line';
import {cn} from '#/utils/cn';

type TripFormProps = Readonly<{
  form: TripFormApi;
  trip: Trip;
  /** The fields are shown, in place of the trip in one line. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The plan waits for the visitor to connect an AI. */
  waiting: boolean;
  onStop: () => void;
}>;

/** The trip as it is, the button that starts its plan, and a way to change it. */
export const TripForm: FC<TripFormProps> = ({
  form,
  trip,
  open,
  onOpenChange,
  waiting,
  onStop,
}) => {
  const fieldsId = useId();
  const fields = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    // They stand before the button that opened them.
    if (open && !wasOpen.current) fields.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      className="flex flex-col items-start gap-3"
    >
      <div
        ref={fields}
        id={fieldsId}
        role="group"
        aria-label="What the AI is asked"
        tabIndex={-1}
        hidden={!open}
        className="w-full"
      >
        {open ? (
          <FieldGroup className="gap-4">
            <form.AppField name="description">
              {(field) => (
                <field.TextareaField
                  label="What do you need to find out there?"
                  maxLength={800}
                />
              )}
            </form.AppField>
            <div className="grid grid-cols-3 items-start gap-3">
              <form.AppField name="days">
                {(field) => <field.NumberField label="Length" unit="days" />}
              </form.AppField>
              <form.AppField name="budgetUsd">
                {(field) => (
                  <field.NumberField
                    label="Budget"
                    unit="USD"
                    placeholder="Any"
                  />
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
          </FieldGroup>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {waiting ? (
          <Button
            type="button"
            onClick={(event) => {
              // React turns this into the submit button before the click is over,
              // which would then plan again.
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
        <Button
          type="button"
          variant="link"
          aria-expanded={open}
          aria-controls={fieldsId}
          onClick={() => onOpenChange(!open)}
          className="h-auto gap-1 p-0 has-[>svg]:px-0"
        >
          Change the trip
          <ChevronDownIcon className={cn(open && 'rotate-180')} />
        </Button>
      </div>
      {open ? null : <TripLine trip={trip} />}
    </form>
  );
};
