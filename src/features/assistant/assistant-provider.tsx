import type {FC, ReactNode} from 'react';

import {Suspense, createContext, lazy, use, useRef, useState} from 'react';
import {ClientOnly} from '@tanstack/react-router';

const Assistant = lazy(async () => {
  const module = await import('#/features/assistant/views/assistant');
  return {default: module.Assistant};
});

/** What the page can ask of the assistant. */
export type AssistantHandle = Readonly<{ask: (question: string) => void}>;

type AssistantControls = Readonly<{
  open: boolean;
  toggle: () => void;
  /** Opens the assistant and asks, as soon as an AI is connected. */
  ask: (question: string) => void;
}>;

const AssistantContext = createContext<AssistantControls | null>(null);

export const useAssistant = () => {
  const controls = use(AssistantContext);
  if (!controls) throw new Error('useAssistant needs an AssistantProvider');
  return controls;
};

type AssistantProviderProps = Readonly<{children: ReactNode}>;

/** Holds one assistant for all pages, so the conversation goes along. */
export const AssistantProvider: FC<AssistantProviderProps> = ({children}) => {
  const [open, setOpen] = useState(false);
  const assistant = useRef<AssistantHandle>(null);
  const early = useRef<string>(undefined);

  const attach = (handle: AssistantHandle | null) => {
    assistant.current = handle;
    if (!handle || early.current === undefined) return;
    // Asked while the assistant's code was still on its way.
    handle.ask(early.current);
    early.current = undefined;
  };

  const ask = (question: string) => {
    setOpen(true);
    if (assistant.current) assistant.current.ask(question);
    else early.current = question;
  };

  return (
    <AssistantContext value={{open, toggle: () => setOpen(!open), ask}}>
      {children}
      <ClientOnly>
        <Suspense>
          <Assistant ref={attach} open={open} onOpenChange={setOpen} />
        </Suspense>
      </ClientOnly>
    </AssistantContext>
  );
};
