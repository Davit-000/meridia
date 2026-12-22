import type {ProviderSession} from '@tensorpass/aiconnect';

import {useEffect, useRef, useState} from 'react';
import {answeringState} from '@tensorpass/aiconnect';
import {failureText, useAiConnect} from '@tensorpass/aiconnect-react';

import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

type Task = (session: ProviderSession, signal: AbortSignal) => Promise<void>;

/**
 * Runs one task at a time on the visitor's AI, outside a chat. A task started
 * before they connected opens the connect window, then starts on its own.
 */
export const useVisitorAi = () => {
  const {client, state, failureMessages, isPickerOpen, openPicker} =
    useAiConnect();
  const [status, setStatus] = useState<'idle' | 'waiting' | 'running'>('idle');
  const [problem, setProblem] = useState<string>();
  const waiting = useRef<Task>(undefined);
  const running = useRef<AbortController>(undefined);

  const run = async (task: Task) => {
    const answering = answeringState(client.state);
    if (!answering) return;
    const controller = new AbortController();
    running.current = controller;
    setStatus('running');
    try {
      await task(answering.session, controller.signal);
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
    if (answeringState(client.state)) {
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
    if (task && answeringState(state)) {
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
