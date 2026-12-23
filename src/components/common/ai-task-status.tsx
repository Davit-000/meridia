import type {FC} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';
import {Marker, MarkerContent, MarkerIcon} from '#/components/ui/marker';
import {Spinner} from '#/components/ui/spinner';

type AiTaskStatusProps = Readonly<{
  status: 'idle' | 'waiting' | 'running';
  running: string;
  problem?: string;
}>;

/** How a task on the visitor's AI is getting on, announced to screen readers. */
export const AiTaskStatus: FC<AiTaskStatusProps> = ({
  status,
  running,
  problem,
}) => (
  <>
    <div role="status" className="wrap-anywhere empty:hidden">
      {status === 'idle' ? null : (
        <Marker>
          <MarkerIcon>
            <Spinner role="presentation" aria-label={undefined} />
          </MarkerIcon>
          <MarkerContent>
            {status === 'running' ? running : 'Connect your AI to continue'}
          </MarkerContent>
        </Marker>
      )}
    </div>
    {problem ? <ErrorAlert>{problem}</ErrorAlert> : null}
  </>
);
