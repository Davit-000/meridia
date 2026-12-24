import type {ComponentType, FC, ReactNode, Ref, RefObject} from 'react';

import {
  Suspense,
  createContext,
  lazy,
  use,
  useEffect,
  useRef,
  useState,
} from 'react';
import {CatchBoundary} from '@tanstack/react-router';

import {AssistantCodeContext} from '#/features/assistant/hooks/use-assistant-code';
import {useLinkedQuestion} from '#/features/assistant/hooks/use-linked-question';
import {useReturnFocus} from '#/features/assistant/hooks/use-return-focus';
import {
  hasUnfinished,
  keptQuestion,
} from '#/features/assistant/utils/kept-question';
import {AssistantFrame} from '#/features/assistant/views/assistant-frame';
import {
  AssistantLoading,
  AssistantTrouble,
} from '#/features/assistant/views/assistant-stand-ins';

type Wish = Readonly<{
  question: string;
  /** Asks it at once. Otherwise it waits in the field for the visitor. */
  send: boolean;
}>;

/** What the page can ask of the assistant. */
export type AssistantHandle = Readonly<{take: (wish: Wish) => void}>;

export type AssistantProps = Readonly<{
  ref: Ref<AssistantHandle>;
  /** Where it shows itself, or null while the panel is closed. */
  slot: HTMLElement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

type AssistantControls = Readonly<{
  open: boolean;
  toggle: () => void;
  /** Opens the assistant and asks, as soon as an AI is connected. */
  ask: (question: string) => void;
  /** Opens the assistant with this question in its field, and sends nothing. */
  draft: (question: string) => void;
  /** Fetches the assistant's code, for a pointer on its way to the button. */
  prepare: () => void;
  /** Takes the focus when the assistant closes and its opener is gone. */
  button: RefObject<HTMLButtonElement | null>;
}>;

const AssistantContext = createContext<AssistantControls | null>(null);

export const useAssistant = () => {
  const controls = use(AssistantContext);
  if (!controls) throw new Error('useAssistant needs an AssistantProvider');
  return controls;
};

const load = async () => {
  const module = await import('#/features/assistant/views/assistant');
  return {default: module.Assistant};
};
// React remembers a load that failed for as long as the component lives.
const freshCode = (): ComponentType<AssistantProps> => lazy(load);

type AssistantProviderProps = Readonly<{children: ReactNode}>;

/**
 * Holds one assistant for all pages, so the conversation goes along. Its code
 * comes when something first needs it, and a page goes on without it.
 */
export const AssistantProvider: FC<AssistantProviderProps> = ({children}) => {
  const [open, setOpen] = useState(false);
  const [needed, setNeeded] = useState(false);
  const [{Assistant, attempt}, setCode] = useState(() => ({
    Assistant: freshCode(),
    attempt: 0,
  }));
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const {button, remember, giveBack} = useReturnFocus(open);
  const assistant = useRef<AssistantHandle>(null);
  const early = useRef<Wish>(undefined);

  const change = (next: boolean) => {
    if (next) remember();
    if (next) setNeeded(true);
    setOpen(next);
  };

  const attach = (handle: AssistantHandle | null) => {
    assistant.current = handle;
    if (!handle || !early.current) return;
    // Asked while the assistant's code was still on its way.
    handle.take(early.current);
    early.current = undefined;
  };

  const take = (wish: Wish) => {
    change(true);
    if (assistant.current) assistant.current.take(wish);
    else early.current = wish;
  };
  const draft = (question: string) => take({question, send: false});
  useLinkedQuestion(draft);

  useEffect(() => {
    if (keptQuestion()) change(true);
    else if (hasUnfinished()) setNeeded(true);
    // Only what the page finds when it loads.
  }, []);

  const tryAgain = () =>
    setCode({Assistant: freshCode(), attempt: attempt + 1});

  return (
    <AssistantContext
      value={{
        open,
        toggle: () => change(!open),
        ask: (question) => take({question, send: true}),
        draft,
        prepare: () => void load().catch(() => {}),
        button,
      }}
    >
      {children}
      <AssistantFrame
        open={open}
        onOpenChange={change}
        onClosed={giveBack}
        slotRef={setSlot}
      />
      {needed ? (
        <AssistantCodeContext value={{slot, attempt, tryAgain}}>
          <CatchBoundary
            getResetKey={() => attempt}
            errorComponent={AssistantTrouble}
          >
            <Suspense fallback={<AssistantLoading />}>
              <Assistant
                ref={attach}
                slot={slot}
                open={open}
                onOpenChange={change}
              />
            </Suspense>
          </CatchBoundary>
        </AssistantCodeContext>
      ) : null}
    </AssistantContext>
  );
};
