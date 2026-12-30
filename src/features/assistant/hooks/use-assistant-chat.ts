import type {WalletFailureCode} from '@tensorpass/aiconnect';
import type {PreparedAttachment} from '@tensorpass/aiconnect-react';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';

import {useCallback, useEffect, useRef, useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useRouter} from '@tanstack/react-router';
import {useAiChat, useAiConnect} from '@tensorpass/aiconnect-react';

import {useHandOver} from '#/features/assistant/hooks/use-hand-over';
import {approvalPolicy} from '#/features/assistant/utils/approval-policy';
import {assistantPrompt} from '#/features/assistant/utils/assistant-prompt';
import {
  keepQuestion,
  keptQuestion,
} from '#/features/assistant/utils/kept-question';
import {pageTools} from '#/features/assistant/utils/page-tools';
import {recoveryOf} from '#/features/assistant/utils/recovery';
import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';
import {guards} from '#/features/shop-tools/utils/guards';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {answererOf} from '#/features/visitor-ai/utils/answerer';
import {NO_SIGN_IN, followSignIn} from '#/integrations/ai-connect/sign-in-end';
import {
  combineTools,
  tracedTools,
} from '#/integrations/ai-connect/tool-sources';

type Question = Readonly<{
  text: string;
  attachments: Array<PreparedAttachment>;
}>;

/** Refusals that say the free answers of this site are over for the visitor. */
const FREE_ENDED: ReadonlySet<string> = new Set<WalletFailureCode>([
  'free_used',
  'free_busy',
  'free_refused',
]);

/**
 * The conversation with the visitor's AI. A question asked before an AI is
 * connected waits, and goes out once one is. `onUnanswered` gets back a question
 * that failed on a sign-in that is over now.
 */
export const useAssistantChat = (onUnanswered: (question: string) => void) => {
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
  const [waiting, setWaiting] = useState<Question | undefined>(() => {
    const kept = keptQuestion();
    return kept && !kept.hadFiles
      ? {text: kept.text, attachments: []}
      : undefined;
  });
  /** Who answered the last turns. Of those from before a reload nobody knows. */
  const [answerers, setAnswerers] = useState<ReadonlyArray<Answerer>>([]);
  /** The visitor asked, and we have not yet shown them the way to connect. */
  const owesConnection = useRef(false);
  const signIns = useRef(NO_SIGN_IN);

  const ask = (text: string, attachments: Array<PreparedAttachment> = []) => {
    const question = {text: text.trim(), attachments};
    const empty = !question.text && attachments.length === 0;
    if (empty) return;
    owesConnection.current = true;
    setWaiting(question);
  };

  const connect = useCallback(() => {
    if (client.state.status === 'disconnected') void client.connect();
    else openPicker();
  }, [client, openPicker]);

  // A hand-over to another browser takes the waiting question along, and so does
  // a new load of this page.
  const safariUrl = useHandOver(waiting?.text ?? '');
  useEffect(() => keepQuestion(waiting), [waiting]);

  useEffect(() => {
    // Read here, before a question goes out: the same state can make the free
    // answers take the last visitor's question at once.
    const next = followSignIn(signIns.current, state);
    signIns.current = next.follow;
    if (next.end === 'signedOut') {
      // AI Connect lets it go on only with a sign-in started on this page.
      owesConnection.current = false;
      if (waiting) setWaiting(undefined);
      return;
    }
    if (!waiting) return;
    if (chat.answering) {
      setWaiting(undefined);
      const answerer = answererOf({free: state.status === 'noWallet'});
      setAnswerers((earlier) => [...earlier, answerer]);
      // Stops an answer that still runs, or that waits for an approval.
      void chat.send(waiting);
      return;
    }
    // While a wallet is still looked for, the next state decides.
    if (!owesConnection.current || state.status === 'checking') return;
    owesConnection.current = false;
    connect();
  }, [waiting, chat, state, connect]);

  const last = chat.turns.at(-1);
  /** We took turns back ourselves, so that is not the end of a sign-in. */
  const tookBack = useRef(false);
  const {refusal, dropFailedTurn: dropTurn} = chat;
  const dropFailedTurn = useCallback(() => {
    tookBack.current = true;
    dropTurn();
    setAnswerers((earlier) => earlier.slice(0, -1));
  }, [dropTurn]);
  useEffect(() => {
    if (!refusal || !FREE_ENDED.has(refusal)) return;
    if (!last?.failed || last.answer) return;
    // The question is kept, and goes out on the visitor's own account.
    dropFailedTurn();
    owesConnection.current = true;
    setWaiting({text: last.question, attachments: last.attachments ?? []});
  }, [refusal, last, dropFailedTurn]);

  /**
   * What can be done about an answer that failed. A turn whose tools ran is not
   * marked as failed. It stays, and the next request reads what they returned.
   */
  const recovery =
    chat.error && last && !waiting
      ? recoveryOf(last, {answering: chat.answering})
      : undefined;

  const askAgain = () => {
    if (!last) return;
    if (last.failed && !last.answer) dropFailedTurn();
    ask(last.question, last.attachments);
  };

  const {reset: resetChat} = chat;
  const reset = () => {
    tookBack.current = true;
    setWaiting(undefined);
    setAnswerers([]);
    resetChat();
  };

  const answererAt = (index: number) =>
    isScripted() ? 'scripted' : answerers.at(index - chat.turns.length);

  const unanswered = recovery?.askAgain ? last?.question : undefined;

  // Answers belong to the sign-in that gave them. AI Connect takes them away when
  // it ends or another one replaces it, and a question that failed goes with
  // them. So the last look at the conversation tells which one that was.
  const shown = useRef({turns: 0, unanswered});
  useEffect(() => {
    const before = shown.current;
    const ended =
      before.turns > 0 && chat.turns.length === 0 && !tookBack.current;
    tookBack.current = false;
    shown.current = {turns: chat.turns.length, unanswered};
    if (!ended) return;
    setAnswerers([]);
    // Not sent anywhere else, since free answers would take it at once.
    if (before.unanswered) onUnanswered(before.unanswered);
  }, [chat.turns, unanswered, onUnanswered]);

  return {
    ...chat,
    ask,
    waiting,
    safariUrl,
    connect,
    recovery,
    askAgain,
    reset,
    answererAt,
  };
};

export type AssistantChat = ReturnType<typeof useAssistantChat>;
