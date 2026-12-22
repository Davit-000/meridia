import {createFormHook} from '@tanstack/react-form';

import {NumberField} from '#/components/fields/number-field';
import {TextareaField} from '#/components/fields/textarea-field';
import {fieldContext, formContext} from '#/integrations/form-context';

export const {useAppForm} = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {NumberField, TextareaField},
  formComponents: {},
});
