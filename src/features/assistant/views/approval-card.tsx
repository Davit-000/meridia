import type {ToolActivity} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {CheckIcon, KeyRoundIcon} from 'lucide-react';

import {LoadingButton} from '#/components/common/loading-button';
import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {KitTable} from '#/features/reservations/views/kit-table';
import {TOOL, ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';

/** What the call would do, worked out here and not taken from the model. */
const Details: FC<Readonly<{call: ToolActivity['call']}>> = ({call}) => {
  if (call.name === TOOL.cancelReservation) {
    return <Text>Cancels reservation {String(call.arguments.id)}.</Text>;
  }
  const kit = ToolInputs.reserveKit.safeParse(call.arguments);
  return kit.success ? <KitTable items={kit.data.items} /> : null;
};

type ApprovalCardProps = Readonly<{activity: ToolActivity; title: string}>;

/** Holds a write until the visitor agrees, with a click or with a passkey. */
export const ApprovalCard: FC<ApprovalCardProps> = ({activity, title}) => {
  const {call, approval, decide} = activity;
  const passkey = approval?.step === 'verify';
  const checking = approval?.checking ?? false;

  return (
    <SectionCard
      title={title}
      description={
        passkey
          ? 'Held for 48 hours. You pay when you collect.'
          : 'This needs your approval.'
      }
      footer={
        <div className="flex flex-wrap gap-3">
          <LoadingButton
            size="sm"
            loading={checking}
            loadingLabel="Checking"
            onClick={() => decide?.(passkey ? 'verify' : 'approve')}
          >
            {passkey ? (
              <KeyRoundIcon data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            {passkey ? 'Confirm with a passkey' : 'Approve'}
          </LoadingButton>
          <Button
            size="sm"
            variant="outline"
            disabled={checking}
            onClick={() => decide?.('decline')}
          >
            Decline
          </Button>
        </div>
      }
    >
      <Details call={call} />
      {passkey ? (
        <Text variant="small" className="pt-3">
          AI Connect holds this call until you confirm. The shop’s server checks
          your passkey.
        </Text>
      ) : null}
    </SectionCard>
  );
};
