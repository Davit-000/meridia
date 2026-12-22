import type {ComponentProps, FC} from 'react';

import {Button} from '#/components/ui/button';
import {Spinner} from '#/components/ui/spinner';

type LoadingButtonProps = Readonly<
  ComponentProps<typeof Button> & {loading: boolean; loadingLabel: string}
>;

export const LoadingButton: FC<LoadingButtonProps> = ({
  loading,
  loadingLabel,
  children,
  ...props
}) => (
  <Button {...props} disabled={loading || props.disabled}>
    {loading ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
    {loading ? loadingLabel : children}
  </Button>
);
