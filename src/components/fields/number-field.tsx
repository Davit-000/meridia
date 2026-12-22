import type {ComponentProps, FC} from 'react';

import {useId} from 'react';

import {Field, FieldError, FieldLabel} from '#/components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '#/components/ui/input-group';
import {useFieldContext} from '#/integrations/form-context';

type NumberFieldProps = Readonly<
  {label: string; unit: string} & Pick<ComponentProps<'input'>, 'placeholder'>
>;

export const NumberField: FC<NumberFieldProps> = ({label, unit, ...props}) => {
  const field = useFieldContext<number | undefined>();
  const id = useId();
  const unitId = `${id}-unit`;
  const errorId = `${id}-error`;
  const {errors, isValid} = field.state.meta;

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput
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
          aria-describedby={isValid ? unitId : `${unitId} ${errorId}`}
          {...props}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText id={unitId}>{unit}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
};
