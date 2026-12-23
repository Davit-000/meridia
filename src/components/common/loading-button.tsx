import type {ComponentProps, FC} from 'react';

import {Button} from '#/components/ui/button';
import {Spinner} from '#/components/ui/spinner';

type LoadingButtonProps = Readonly<
  ComponentProps<typeof Button> & {loading: boolean; loadingLabel: string}
>;

/**
 * A button that waits for what it started. It ignores presses meanwhile, but is
 * not `disabled`: a browser takes the focus from a disabled button, and whoever
 * uses the keyboard would start at the top of the page again.
 */
export const LoadingButton: FC<LoadingButtonProps> = ({
  loading,
  loadingLabel,
  children,
  onClick,
  ...props
}) => (
  <Button
    {...props}
    aria-disabled={loading || undefined}
    onClick={loading ? (event) => event.preventDefault() : onClick}
  >
    {loading ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
    {loading ? loadingLabel : children}
  </Button>
);
