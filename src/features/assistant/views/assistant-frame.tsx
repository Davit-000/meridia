import type {FC, Ref} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';

type AssistantFrameProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Once it is gone from the page. */
  onClosed: () => void;
  /** Where the conversation goes, or what stands in for it. */
  slotRef: Ref<HTMLDivElement>;
}>;

/**
 * The panel beside the page. It comes with every page and opens at once, while
 * the assistant itself can still be on its way.
 */
export const AssistantFrame: FC<AssistantFrameProps> = ({
  open,
  onOpenChange,
  onClosed,
  slotRef,
}) => {
  const {state, isPickerOpen, closePicker} = useAiConnect();
  const free = useAnswerer() === 'free';

  return (
    // Not modal: the page beside it stays usable.
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        className="w-full gap-0 sm:w-(--assistant-width) sm:max-w-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed();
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
        </SheetHeader>
        <div ref={slotRef} className="flex min-h-0 flex-1 flex-col" />
      </SheetContent>
    </Sheet>
  );
};
