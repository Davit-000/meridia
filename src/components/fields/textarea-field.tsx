import type {ComponentProps, FC} from 'react';

import {useId} from 'react';

import {Field, FieldError, FieldLabel} from '#/components/ui/field';
import {Textarea} from '#/components/ui/textarea';
import {useFieldContext} from '#/integrations/form-context';

type TextareaFieldProps = Readonly<
  {label: string} & Pick<
    ComponentProps<'textarea'>,
    'placeholder' | 'rows' | 'maxLength'
  >
>;

export const TextareaField: FC<TextareaFieldProps> = ({label, ...props}) => {
  const field = useFieldContext<string>();
  const id = useId();
  const errorId = `${id}-error`;
  const {errors, isValid} = field.state.meta;

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={id} className="text-base font-semibold">
        {label}
      </FieldLabel>
      <Textarea
        id={id}
        name={field.name}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={!isValid}
        aria-describedby={isValid ? undefined : errorId}
        {...props}
      />
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
};
