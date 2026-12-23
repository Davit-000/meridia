import type {PreparedAttachment} from '@tensorpass/aiconnect-react';

import {useEffect, useRef, useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useRouter} from '@tanstack/react-router';
import {useAiChat, useAiConnect} from '@tensorpass/aiconnect-react';

import {approvalPolicy} from '#/features/assistant/utils/approval-policy';
import {assistantPrompt} from '#/features/assistant/utils/assistant-prompt';
import {pageTools} from '#/features/assistant/utils/page-tools';
import {guards} from '#/features/shop-tools/utils/guards';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {
  combineTools,
  tracedTools,
} from '#/integrations/ai-connect/tool-sources';

type Question = Readonly<{
  text: string;
  attachments: Array<PreparedAttachment>;
}>;

/** Refusals that say the free answers of this site are over for the visitor. */
const FREE_ENDED = new Set(['free_used', 'free_busy', 'free_refused']);

/**
 * The conversation with the visitor's AI. A question asked before an AI is
 * connected waits, and goes out once one is.
 */
export const useAssistantChat = () => {
  const router = useRouter();
  const {client, state, openPicker} = useAiConnect();
  // The chat needs the same tools for as long as it lives.
  const [tools] = useState(() =>
    tracedTools(combineTools(shopTools, pageTools(router)), 'Assistant'),
  );
  const queryClient = useQueryClient();
  const [approval] = useState(() => approvalPolicy(queryClient));
  const chat = useAiChat({
    system: assistantPrompt(),
    tools,
    guards,
    approval,
  });
  const [waiting, setWaiting] = useState<Question>();
  /** The visitor asked, and we have not yet shown them the way to connect. */
  const owesConnection = useRef(false);

  const ask = (text: string, attachments: Array<PreparedAttachment> = []) => {
    const question = {text: text.trim(), attachments};
    const empty = !question.text && attachments.length === 0;
    if (empty) return;
    owesConnection.current = true;
    setWaiting(question);
  };

  // A hand-over to another browser takes the waiting question along.
  useEffect(() => {
    client.carryQuestion(waiting?.text ?? '');
  }, [client, waiting]);

  useEffect(() => {
    if (!waiting) return;
    if (chat.answering) {
      setWaiting(undefined);
      // Stops an answer that still runs, or that waits for an approval.
      void chat.send(waiting);
      return;
    }
    // While a wallet is still looked for, the next state decides.
    if (!owesConnection.current || state.status === 'checking') return;
    owesConnection.current = false;
    if (state.status === 'disconnected') void client.connect();
    else openPicker();
  }, [waiting, chat, state, client, openPicker]);

  const last = chat.turns.at(-1);
  const {refusal, dropFailedTurn} = chat;
  useEffect(() => {
    if (!refusal || !FREE_ENDED.has(refusal)) return;
    if (!last?.failed || last.answer) return;
    // The question is kept, and goes out on the visitor's own account.
    dropFailedTurn();
    owesConnection.current = true;
    setWaiting({text: last.question, attachments: last.attachments ?? []});
  }, [refusal, last, dropFailedTurn]);

  // A turn whose tools ran is not asked again, so nothing is done twice.
  const retry = last?.failed
    ? () => {
        dropFailedTurn();
        ask(last.question, last.attachments);
      }
    : undefined;

  const reset = () => {
    setWaiting(undefined);
    chat.reset();
  };

  // Answers belong to the account that gave them, and go when it signs out.
  const account = state.status === 'connected' ? state.account : undefined;
  const {reset: resetChat} = chat;
  const lastAccount = useRef(account);
  useEffect(() => {
    if (lastAccount.current && !account) resetChat();
    lastAccount.current = account;
  }, [account, resetChat]);

  return {...chat, ask, waiting, retry, reset};
};

export type AssistantChat = ReturnType<typeof useAssistantChat>;
