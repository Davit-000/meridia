import type {ComponentProps, FC, ReactNode} from 'react';

import {useId} from 'react';

import {Field, FieldError, FieldLabel} from '#/components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from '#/components/ui/input-group';
import {useFieldContext} from '#/integrations/form-context';

type TextareaFieldProps = Readonly<
  {
    label: string;
    /** Buttons under the text, inside its frame. */
    actions?: ReactNode;
  } & Pick<
    ComponentProps<'textarea'>,
    'placeholder' | 'maxLength' | 'onKeyDown'
  >
>;

export const TextareaField: FC<TextareaFieldProps> = ({
  label,
  actions,
  ...props
}) => {
  const field = useFieldContext<string>();
  const id = useId();
  const errorId = `${id}-error`;
  const {errors, isValid} = field.state.meta;

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupTextarea
          id={id}
          name={field.name}
          value={field.state.value}
          onChange={(event) => field.handleChange(event.target.value)}
          onBlur={field.handleBlur}
          aria-invalid={!isValid}
          aria-describedby={isValid ? undefined : errorId}
          {...props}
        />
        {actions ? (
          <InputGroupAddon align="block-end" className="flex-wrap">
            {actions}
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
};
