import type {ComponentProps, FC} from 'react';

import {useId} from 'react';

import {Field, FieldError, FieldLabel} from '#/components/ui/field';
import {Input} from '#/components/ui/input';
import {useFieldContext} from '#/integrations/form-context';

type NumberFieldProps = Readonly<
  {label: string} & Pick<ComponentProps<'input'>, 'placeholder'>
>;

export const NumberField: FC<NumberFieldProps> = ({label, ...props}) => {
  const field = useFieldContext<number | undefined>();
  const id = useId();
  const errorId = `${id}-error`;
  const {errors, isValid} = field.state.meta;

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={id} className="text-base font-semibold">
        {label}
      </FieldLabel>
      <Input
        id={id}
        name={field.name}
        type="number"
        inputMode="numeric"
        value={field.state.value ?? ''}
        onChange={({target}) =>
          field.handleChange(target.value === '' ? undefined : +target.value)
        }
        onBlur={field.handleBlur}
        aria-invalid={!isValid}
        aria-describedby={isValid ? undefined : errorId}
        className="tabular-nums"
        {...props}
      />
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
};
