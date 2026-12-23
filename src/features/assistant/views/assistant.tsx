import type {AssistantHandle} from '#/features/assistant/views/assistant-provider';
import type {FC, Ref} from 'react';

import {useImperativeHandle, useRef} from 'react';
import {SquarePenIcon} from 'lucide-react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Button} from '#/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet';
import {useAssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import {useAssistantDraft} from '#/features/assistant/hooks/use-assistant-draft';
import {useKeptFocus} from '#/features/assistant/hooks/use-kept-focus';
import {useUncoveredPage} from '#/features/assistant/hooks/use-uncovered-page';
import {AssistantComposer} from '#/features/assistant/views/assistant-composer';
import {AssistantConversation} from '#/features/assistant/views/assistant-conversation';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';

type AssistantProps = Readonly<{
  ref: Ref<AssistantHandle>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

/** The conversation and the draft live here and not in the sheet, which closes. */
export const Assistant: FC<AssistantProps> = ({ref, open, onOpenChange}) => {
  const {state, isPickerOpen, closePicker} = useAiConnect();
  const free = useAnswerer() === 'free';
  const chat = useAssistantChat();
  const draft = useAssistantDraft(() => onOpenChange(true));
  const keptFocus = useKeptFocus();
  useUncoveredPage(open, () => onOpenChange(false));
  const field = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ask: (question) => chat.ask(question)}));

  return (
    // Not modal: the page beside it stays usable.
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        {...keptFocus}
        {...draft.dropTarget}
        className="w-full gap-0 sm:w-(--assistant-width) sm:max-w-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          field.current?.focus();
        }}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (!isPickerOpen) return;
          // The connect window over it closes first, and alone. Keeping the key
          // from the sheet keeps it from that window too.
          event.preventDefault();
          closePicker();
        }}
      >
        <SheetHeader className="border-b pr-24">
          <SheetTitle>Ask Meridian</SheetTitle>
          <SheetDescription>
            {state.status === 'connected'
              ? `Answers come from ${state.providerName}`
              : free
                ? 'Answers come from TensorPass, for free'
                : 'Answers come from your own AI account'}
          </SheetDescription>
          {chat.turns.length > 0 ? (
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
        </SheetHeader>
        <AssistantConversation chat={chat} />
        <AssistantComposer chat={chat} draft={draft} fieldRef={field} />
      </SheetContent>
    </Sheet>
  );
};
