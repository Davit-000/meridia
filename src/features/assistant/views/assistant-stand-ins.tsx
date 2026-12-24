import type {FC} from 'react';

import {createPortal} from 'react-dom';
import {RotateCwIcon} from 'lucide-react';

import {ErrorAlert} from '#/components/common/error-alert';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {Marker, MarkerContent, MarkerIcon} from '#/components/ui/marker';
import {Spinner} from '#/components/ui/spinner';
import {useAssistantCode} from '#/features/assistant/hooks/use-assistant-code';

/** In the panel while the assistant is on its way. */
export const AssistantLoading: FC = () => {
  const {slot} = useAssistantCode();
  return slot
    ? createPortal(
        <Marker role="status" className="p-4">
          <MarkerIcon>
            <Spinner role="presentation" aria-label={undefined} />
          </MarkerIcon>
          <MarkerContent>Loading the assistant</MarkerContent>
        </Marker>,
        slot,
      )
    : null;
};

/** In the panel when the assistant did not load, or broke. The page goes on. */
export const AssistantTrouble: FC = () => {
  const {slot, attempt, tryAgain} = useAssistantCode();
  return slot
    ? createPortal(
        <div className="flex flex-col items-start gap-3 p-4">
          <ErrorAlert>
            The assistant did not load. The rest of the site still works.
          </ErrorAlert>
          <Button size="sm" onClick={tryAgain}>
            <RotateCwIcon data-icon="inline-start" />
            Try again
          </Button>
          {attempt > 0 ? (
            <>
              <Text variant="small">
                Still nothing? Check your connection. After an update of the
                shop, only a new load of the page helps.
              </Text>
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Load the page again
              </Button>
            </>
          ) : null}
        </div>,
        slot,
      )
    : null;
};
