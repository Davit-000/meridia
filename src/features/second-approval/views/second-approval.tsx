import type {FC} from 'react';
import type {OwnRequest} from '#/features/second-approval/queries/use-own-request-query';

import {useEffect, useRef} from 'react';
import {useSelector} from '@tanstack/react-store';
import {useQueryClient} from '@tanstack/react-query';
import {useRouter} from '@tanstack/react-router';
import {MonitorSmartphoneIcon} from 'lucide-react';
import {toast} from 'sonner';

import {LoadingButton} from '#/components/common/loading-button';
import {Button} from '#/components/ui/button';
import {Dialog, DialogContent} from '#/components/ui/dialog';
import {refreshShop} from '#/features/reservations/hooks/use-shop-refresh';
import {useWithdrawRequestMutation} from '#/features/second-approval/mutations/use-withdraw-request-mutation';
import {useOwnRequestQuery} from '#/features/second-approval/queries/use-own-request-query';
import {
  endRehearsal,
  forgetRequest,
  harbourAtom,
  hideHarbour,
  recallRequest,
  rehearse,
  showRequest,
} from '#/features/second-approval/utils/request-window';
import {Rehearsal} from '#/features/second-approval/views/rehearsal';
import {RequestLink} from '#/features/second-approval/views/request-link';
import {SecondApprovalView} from '#/features/second-approval/views/second-approval-view';

const TOAST = 'second-approval';

/** Tells how it stands while the window is closed. */
const useNotice = (request: OwnRequest | null | undefined, shown: boolean) => {
  const router = useRouter();
  const id = request?.id;
  const state = request?.state;
  const reservationId = request?.reservationId;

  // Sonner dismisses a frame later. With nothing there yet, that would take the
  // notice that comes in between.
  const noticed = useRef(false);

  useEffect(() => {
    if (!id || shown) {
      if (noticed.current) toast.dismiss(TOAST);
      noticed.current = false;
      return;
    }
    noticed.current = true;
    if (state === 'waiting') {
      toast('A second person has yet to decide', {
        id: TOAST,
        duration: Infinity,
        action: {label: 'Show the code', onClick: () => showRequest(id)},
      });
    } else if (state === 'approved') {
      toast.success(`Approved, and reserved as ${reservationId}`, {
        id: TOAST,
        duration: Infinity,
        action: {
          label: 'View',
          onClick: () => {
            forgetRequest();
            void router.navigate({to: '/reservations'});
          },
        },
      });
    } else {
      toast('No approval came. Nothing was reserved.', {
        id: TOAST,
        duration: Infinity,
        action: {label: 'Details', onClick: () => showRequest(id)},
      });
    }
  }, [id, state, reservationId, shown, router]);
};

type RequestViewProps = Readonly<{request: OwnRequest}>;

const RequestView: FC<RequestViewProps> = ({request}) => {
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

/**
 * The window for a kit above the limit, and the notice while it is closed. It
 * belongs to the site and not to a page, so a visitor can look around meanwhile.
 */
export const SecondApproval: FC = () => {
  const queryClient = useQueryClient();
  const {shown, id, rehearsal} = useSelector(harbourAtom);
  const {data: request} = useOwnRequestQuery(id);
  const reserved = request?.state === 'approved';
  const open = shown && Boolean(rehearsal ?? request);

  useEffect(recallRequest, []);
  // The shop wrote it on the other device's word, so no tool told this page.
  useEffect(() => {
    if (reserved) refreshShop(queryClient);
  }, [reserved, queryClient]);
  useEffect(() => {
    // Longer ago than the shop remembers.
    if (request === null) forgetRequest();
  }, [request]);
  useNotice(request, open);

  const close = () => {
    if (rehearsal) endRehearsal();
    else if (request?.state === 'waiting') hideHarbour();
    else forgetRequest();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        className="dark top-0 left-0 block h-dvh max-w-none translate-0 gap-0 rounded-none border-0 p-0 text-foreground sm:max-w-none [&>[data-slot=dialog-close]]:z-10 [&>[data-slot=dialog-close]_svg]:size-6"
        onOpenAutoFocus={(event) => {
          // Focus on the window, so its title is read and no button is primed.
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        {rehearsal ? (
          <Rehearsal items={rehearsal} onEnd={endRehearsal} />
        ) : request ? (
          <RequestView request={request} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
