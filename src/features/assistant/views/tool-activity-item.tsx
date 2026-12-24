import type {ToolActivity} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {isToolError} from '@tensorpass/aiconnect';

import {ToolStep} from '#/components/common/tool-step';
import {ApprovalCard} from '#/features/assistant/views/approval-card';
import {SecondApprovalCard} from '#/features/assistant/views/second-approval-card';
import {toolWords} from '#/features/assistant/utils/tool-words';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';

const NOTES: Partial<
  Record<NonNullable<ToolActivity['approval']>['status'], string>
> = {
  declined: 'You declined this, so it did not run.',
  expired: 'This waited too long for an answer, so it did not run.',
  blocked: 'A safety check stopped this.',
};

type ToolActivityItemProps = Readonly<{activity: ToolActivity; live: boolean}>;

/** A tool call: the card that asks the visitor, or the line of what it did. */
export const ToolActivityItem: FC<ToolActivityItemProps> = ({
  activity,
  live,
}) => {
  const {call, result, approval} = activity;
  const title = TOOL_TITLES[call.name] ?? call.name;
  const pending = approval?.status === 'pending';

  if (pending && live && activity.decide) {
    return <ApprovalCard activity={activity} title={title} />;
  }

  if (approval?.ticket) {
    return <SecondApprovalCard activity={activity} id={approval.ticket.id} />;
  }

  const note =
    approval?.reason ??
    (pending
      ? 'This was left without an answer, so it did not run.'
      : approval && NOTES[approval.status]);
  const failed = Boolean(note) || (result !== null && isToolError(result));
  const status = failed
    ? 'failed'
    : result !== null
      ? 'done'
      : live
        ? 'running'
        : 'failed';

  return (
    <ToolStep
      title={toolWords(call, status === 'done')}
      input={{}}
      status={status}
      note={note}
    />
  );
};
