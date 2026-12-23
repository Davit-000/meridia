import type {FC} from 'react';
import type {OwnRequest} from '#/features/second-approval/queries/use-own-request-query';

import {useRouter} from '@tanstack/react-router';
import {MonitorSmartphoneIcon} from 'lucide-react';

import {LoadingButton} from '#/components/common/loading-button';
import {Button} from '#/components/ui/button';
import {useWithdrawRequestMutation} from '#/features/second-approval/mutations/use-withdraw-request-mutation';
import {
  forgetRequest,
  rehearse,
} from '#/features/second-approval/utils/request-window';
import {RequestLink} from '#/features/second-approval/views/request-link';
import {SecondApprovalView} from '#/features/second-approval/views/second-approval-view';

type RequestViewProps = Readonly<{request: OwnRequest}>;

/** The visitor's side of a request, with what they can do about it. */
export const RequestView: FC<RequestViewProps> = ({request}) => {
  const {mutate: withdraw, isPending} = useWithdrawRequestMutation();
  const router = useRouter();
  const {id, state, items} = request;

  const close = () => {
    forgetRequest();
    if (state === 'approved') void router.navigate({to: '/reservations'});
  };

  return (
    <SecondApprovalView
      request={request}
      side={
        state === 'waiting' ? (
          <RequestLink secret={request.secret} expiresAt={request.expiresAt} />
        ) : null
      }
      actions={
        state === 'waiting' ? (
          <>
            <LoadingButton
              variant="outline"
              loading={isPending}
              loadingLabel="Withdrawing"
              onClick={() => withdraw(id)}
            >
              Withdraw
            </LoadingButton>
            <Button variant="link" onClick={() => rehearse(items)}>
              <MonitorSmartphoneIcon data-icon="inline-start" />
              Alone? Rehearse it
            </Button>
          </>
        ) : (
          <Button onClick={close}>
            {state === 'approved' ? 'See your reservations' : 'Close'}
          </Button>
        )
      }
    />
  );
};
