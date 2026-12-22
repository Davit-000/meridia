import type {ToolCall} from '@tensorpass/aiconnect';
import type {AiModuleHandle, ChatTurn} from '@tensorpass/aiconnect-react';
import type {FC, Ref} from 'react';

import {useState} from 'react';
import {AiChatPanel} from '@tensorpass/aiconnect-react';
import {useRouter} from '@tanstack/react-router';

import {ASSISTANT_PROMPT} from '#/features/assistant/utils/assistant-prompt';
import {TurnResults} from '#/features/assistant/views/assistant-results';
import {KitTable} from '#/features/reservations/views/kit-table';
import {approvalPolicy} from '#/features/assistant/utils/approval-policy';
import {guards} from '#/features/shop-tools/utils/guards';
import {pageTools} from '#/features/assistant/utils/page-tools';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {
  combineTools,
  tracedTools,
} from '#/integrations/ai-connect/tool-sources';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
} from '#/features/shop-tools/schemas/tool-schemas';

const SUGGESTIONS = [
  'What should I carry on a windy ridge walk under $300?',
  'Compare instruments for a river survey',
  'How do I calibrate the Ridge Altimeter?',
];

/** What an approval card says the call would do. */
const approvalDetails = ({name, arguments: args}: ToolCall) => {
  if (name === TOOL.cancelReservation) {
    return <p>Cancels reservation {String(args.id)}.</p>;
  }
  const kit = ToolInputs.reserveKit.safeParse(args);
  return kit.success ? (
    <>
      <KitTable items={kit.data.items} />
      <p>Held for 48 hours. You pay when you collect.</p>
    </>
  ) : undefined;
};

const renderToolResults = (turn: ChatTurn) => <TurnResults turn={turn} />;

type AssistantProps = Readonly<{
  ref: Ref<AiModuleHandle>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

export const Assistant: FC<AssistantProps> = ({ref, open, onOpenChange}) => {
  const router = useRouter();
  // The panel needs the same tools for as long as it lives.
  const [tools] = useState(() =>
    tracedTools(combineTools(shopTools, pageTools(router)), 'Assistant'),
  );

  return (
    <AiChatPanel
      ref={ref}
      open={open}
      onOpenChange={onOpenChange}
      hideLauncher
      title="Ask Meridian"
      intro="Ask about instruments, guides or your reservations. Answers come from your own AI account and the shop's live catalog."
      placeholder="Ask about an instrument"
      suggestions={SUGGESTIONS}
      system={ASSISTANT_PROMPT}
      tools={tools}
      toolLabels={TOOL_TITLES}
      guards={guards}
      attachments={{maxFiles: 3}}
      approval={approvalPolicy}
      approvalDetails={approvalDetails}
      renderToolResults={renderToolResults}
      credit
    />
  );
};
