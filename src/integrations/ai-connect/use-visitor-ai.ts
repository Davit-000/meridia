import type {ProviderSession} from '@tensorpass/aiconnect';

import {useEffect, useRef, useState} from 'react';
import {failureText, useAiConnect} from '@tensorpass/aiconnect-react';

import {connectionFor} from '#/integrations/ai-connect/connection-for';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

/** Who answers: TensorPass's free answers, or the account of this name. */
export type AnsweredBy = Readonly<{
  name: string;
  free: boolean;
  /** TensorPass counts what it answers, with a plan or without one. */
  counted: boolean;
}>;

type Task = (
  session: ProviderSession,
  signal: AbortSignal,
  by: AnsweredBy,
) => Promise<void>;

type UseVisitorAiOptions = Readonly<{
  /** The requests one task can take. With fewer free answers left, it waits. */
  requests?: number;
}>;

/**
 * Runs one task at a time on the visitor's AI, outside a chat. A task started
 * before they connected opens the connect window, then starts on its own.
 */
export const useVisitorAi = ({requests = 1}: UseVisitorAiOptions = {}) => {
  const {client, state, failureMessages, isPickerOpen, openPicker} =
    useAiConnect();
  const [status, setStatus] = useState<'idle' | 'waiting' | 'running'>('idle');
  const [problem, setProblem] = useState<string>();
  const waiting = useRef<Task>(undefined);
  const running = useRef<AbortController>(undefined);

  const run = async (task: Task) => {
    const free = client.state.status === 'noWallet';
    const answering = connectionFor(client.state, requests);
    if (!answering) return;
    const controller = new AbortController();
    running.current = controller;
    setStatus('running');
    try {
      await task(answering.session, controller.signal, {
        name: answering.providerName,
        free,
        counted: answering.account === 'tensorpass',
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setProblem(
          error instanceof UnusableAnswer
            ? error.message
            : failureText(error, {
                account: answering.providerName,
                host: client.walletHost,
                messages: failureMessages,
              }),
        );
      }
    }
    if (running.current === controller) {
      running.current = undefined;
      setStatus('idle');
    }
  };

  const start = (task: Task) => {
    running.current?.abort();
    setProblem(undefined);
    if (connectionFor(client.state, requests)) {
      void run(task);
      return;
    }
    waiting.current = task;
    setStatus('waiting');
    openPicker();
  };

  const stop = () => {
    waiting.current = undefined;
    running.current?.abort();
    running.current = undefined;
    setStatus('idle');
  };

  const pickerWasOpen = useRef(false);
  useEffect(() => {
    const task = waiting.current;
    const settling =
      state.status === 'connecting' || state.status === 'signingIn';
    if (task && connectionFor(state, requests)) {
      waiting.current = undefined;
      void run(task);
    } else if (task && pickerWasOpen.current && !isPickerOpen && !settling) {
      // The visitor closed the window without connecting.
      stop();
    }
    pickerWasOpen.current = isPickerOpen;
  }, [state, isPickerOpen]);

  useEffect(() => () => running.current?.abort(), []);

  return {start, stop, status, problem};
};
