import type {FC} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';
import {LoadingButton} from '#/components/common/loading-button';
import {useRetry} from '#/hooks/use-retry';
import {passFocusOn} from '#/utils/focus-heir';

type FailedReadingProps = Readonly<{
  /** What could not be read, and what that means for the visitor. */
  children: string;
  /** Reads it again. It resolves either way, as `refetch` of a query does. */
  onRetry: () => Promise<unknown>;
}>;

/**
 * Stands where the data would be. The page asks again by itself too, and says
 * nothing of that: see `againAfterFailure`.
 */
export const FailedReading: FC<FailedReadingProps> = ({children, onRetry}) => {
  const {trying, retry} = useRetry(onRetry);

  return (
    <ErrorAlert
      action={
        <LoadingButton
          ref={passFocusOn}
          variant="link"
          size="xs"
          className="px-0"
          loading={trying}
          loadingLabel="Trying again"
          onClick={retry}
        >
          Try again
        </LoadingButton>
      }
    >
      {children}
    </ErrorAlert>
  );
};
