import type {AssistantProps} from '#/features/assistant/views/assistant-provider';
import type {FC} from 'react';

import {useEffect, useImperativeHandle, useRef} from 'react';
import {createPortal} from 'react-dom';
import {SquarePenIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {useAssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import {useAssistantDraft} from '#/features/assistant/hooks/use-assistant-draft';
import {useKeptFocus} from '#/features/assistant/hooks/use-kept-focus';
import {useUncoveredPage} from '#/features/assistant/hooks/use-uncovered-page';
import {AssistantComposer} from '#/features/assistant/views/assistant-composer';
import {AssistantConversation} from '#/features/assistant/views/assistant-conversation';

/**
 * The conversation and the draft live here and not in the panel, which closes.
 * While it is open, they are shown in its slot.
 */
export const Assistant: FC<AssistantProps> = ({
  ref,
  slot,
  open,
  onOpenChange,
}) => {
  const draft = useAssistantDraft(() => onOpenChange(true));
  const chat = useAssistantChat((question) =>
    draft.setText((written) => written || question),
  );
  const panel = slot?.closest<HTMLElement>('[role=dialog]') ?? null;
  const keptFocus = useKeptFocus(panel);
  useUncoveredPage(open, () => onOpenChange(false));
  const field = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({
    take: ({question, send}) => {
      if (send) {
        chat.ask(question);
        return;
      }
      draft.setText(question);
      field.current?.focus();
    },
  }));

  useEffect(() => {
    if (slot) field.current?.focus();
  }, [slot]);

  return slot
    ? createPortal(
        <div {...keptFocus} {...draft.dropTarget} className="contents">
          {chat.turns.length > 0 || chat.waiting ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="New chat"
              className="absolute top-3 right-12"
              onClick={chat.reset}
            >
              <SquarePenIcon />
            </Button>
          ) : null}
          <AssistantConversation chat={chat} />
          <AssistantComposer chat={chat} draft={draft} fieldRef={field} />
        </div>,
        slot,
      )
    : null;
};
