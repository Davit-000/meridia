import type {ToolActivity} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {QrCodeIcon} from 'lucide-react';

import {LoadingButton} from '#/components/common/loading-button';
import {SectionCard} from '#/components/common/section-card';
import {ButtonLink} from '#/components/router/button-link';
import {Button} from '#/components/ui/button';
import {useWithdrawRequestMutation} from '#/features/second-approval/mutations/use-withdraw-request-mutation';
import {useOwnRequestQuery} from '#/features/second-approval/queries/use-own-request-query';
import {showRequest} from '#/features/second-approval/utils/request-window';
import {KitTable} from '#/features/reservations/views/kit-table';
import {ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';

type SecondApprovalCardProps = Readonly<{
  activity: ToolActivity;
  /** Of the request, as the shop gave it to AI Connect. */
  id: string;
}>;

/** A kit in the chat that a second person decides on, and what came of it. */
export const SecondApprovalCard: FC<SecondApprovalCardProps> = ({
  activity,
  id,
}) => {
  const {data: request} = useOwnRequestQuery(id);
  const {mutate: withdraw, isPending} = useWithdrawRequestMutation();
  const kit = ToolInputs.reserveKit.safeParse(activity.call.arguments);

  const words = () => {
    switch (request?.state) {
      case undefined:
        return request === null
          ? 'This request is over, and the shop no longer keeps how it ended.'
          : 'Reading how it stands.';
      case 'waiting':
        return request.opened
          ? 'Someone has it open on their device.'
          : 'Your passkey confirmed it. Now someone else has to approve it.';
      case 'approved':
        return 'A second person approved it. Held for 48 hours.';
      case 'refused':
        return 'The second person refused. Nothing was reserved.';
      case 'withdrawn':
        return 'The request is withdrawn. Nothing was reserved.';
      case 'expired':
        return 'Nobody decided within ten minutes. Nothing was reserved.';
      case 'failed':
        return `Approved, but not reserved. ${request.problem ?? ''}`;
    }
  };

  return (
    <SectionCard
      title={
        request?.reservationId
          ? `Reservation ${request.reservationId}`
          : 'A second person decides'
      }
      description={<span aria-live="polite">{words()}</span>}
      footer={
        request?.state === 'waiting' ? (
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => showRequest(id)}>
              <QrCodeIcon data-icon="inline-start" />
              Show the code
            </Button>
            <LoadingButton
              size="sm"
              variant="outline"
              loading={isPending}
              loadingLabel="Withdrawing"
              onClick={() => withdraw(id)}
            >
              Withdraw
            </LoadingButton>
          </div>
        ) : request?.state === 'approved' ? (
          <ButtonLink to="/reservations" variant="outline" size="sm">
            See your reservations
          </ButtonLink>
        ) : null
      }
    >
      {kit.success ? <KitTable items={kit.data.items} /> : null}
    </SectionCard>
  );
};
