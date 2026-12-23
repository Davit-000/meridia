import {createContext, use} from 'react';

type AssistantCode = Readonly<{
  /** Where the panel has room for the conversation. Null while it is closed. */
  slot: HTMLElement | null;
  /** How often the visitor asked for the code again. */
  attempt: number;
  tryAgain: () => void;
}>;

export const AssistantCodeContext = createContext<AssistantCode | null>(null);

/** For what stands in the panel while the assistant itself does not. */
export const useAssistantCode = () => {
  const code = use(AssistantCodeContext);
  if (!code) throw new Error('useAssistantCode needs an AssistantProvider');
  return code;
};
