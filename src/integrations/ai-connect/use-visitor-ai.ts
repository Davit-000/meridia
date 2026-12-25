import type {ProviderSession, WalletFailureCode} from '@tensorpass/aiconnect';
import type {WaitingTask} from '#/integrations/ai-connect/waiting-task';

import {useEffect, useRef, useState} from 'react';
import {failureCodeOf} from '@tensorpass/aiconnect';
import {failureText, useAiConnect} from '@tensorpass/aiconnect-react';

import {connectionFor} from '#/integrations/ai-connect/connection-for';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';
import {
  forgetWaiting,
  keepWaiting,
  letWaitingGo,
  takeWaiting,
} from '#/integrations/ai-connect/waiting-task';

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

type Failure = Readonly<{
  text: string;
  /** Why the account refused, where it did. */
  refusal?: WalletFailureCode;
  /** The account that failed. Another one has not. */
  account: string;
}>;

const accountOf = ({
  providerName,
  account,
}: NonNullable<ReturnType<typeof connectionFor>>) =>
  `${account ?? 'wallet'}: ${providerName}`;

type UseVisitorAiOptions = Readonly<{
  /**
   * What the task is called. A sign-in can take the page away, and then a task
   * that waited for it comes back under this name, as `left`.
   */
  name?: string;
  /**
   * The free answers that one task can take. With fewer left, it waits.
   * TensorPass counts a question once, with the requests that bring the results
   * of its tools. A correction is a question of its own.
   */
  answers?: number;
}>;

/**
 * Runs one task at a time on the visitor's AI, outside a chat. A task started
 * before they connected opens the connect window, then starts on its own.
 */
export const useVisitorAi = ({name, answers = 1}: UseVisitorAiOptions = {}) => {
  const {client, state, failureMessages, isPickerOpen, openPicker} =
    useAiConnect();
  const [status, setStatus] = useState<'idle' | 'waiting' | 'running'>('idle');
  const [failure, setFailure] = useState<Failure>();
  const [startedAt, setStartedAt] = useState<number>();
  const [left, setLeft] = useState<WaitingTask>();
  const waiting = useRef<Task>(undefined);
  const running = useRef<AbortController>(undefined);

  // After the first render, which has to match what the server sent.
  useEffect(() => {
    const task = name && takeWaiting(name);
    if (task) setLeft(task);
  }, [name]);

  const run = async (task: Task) => {
    const free = client.state.status === 'noWallet';
    const answering = connectionFor(client.state, answers);
    if (!answering) return;
    const {session} = answering;
    const account = accountOf(answering);
    const controller = new AbortController();
    running.current = controller;
    forgetWaiting();
    setStatus('running');
    setStartedAt(performance.now());
    try {
      await task(session, controller.signal, {
        name: answering.providerName,
        free,
        counted: answering.account === 'tensorpass',
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setFailure(
          error instanceof UnusableAnswer
            ? {text: error.message, account}
            : {
                text: failureText(error, {
                  account: answering.providerName,
                  host: client.walletHost,
                  messages: failureMessages,
                }),
                refusal: failureCodeOf(error) ?? undefined,
                account,
              },
        );
      }
    }
    if (running.current === controller) {
      running.current = undefined;
      setStatus('idle');
    }
  };

  /** `detail` is what the task needs to start again on a new page. */
  const start = (task: Task, detail?: string) => {
    running.current?.abort();
    setFailure(undefined);
    setLeft(undefined);
    if (connectionFor(client.state, answers)) {
      void run(task);
      return;
    }
    waiting.current = task;
    if (name) keepWaiting({name, detail});
    else forgetWaiting();
    setStatus('waiting');
    openPicker();
  };

  const end = () => {
    waiting.current = undefined;
    running.current?.abort();
    running.current = undefined;
    setStatus('idle');
  };

  const stop = () => {
    forgetWaiting();
    end();
  };

  /** For when the visitor has moved on: stops, and says no more of the task. */
  const drop = () => {
    stop();
    setFailure(undefined);
    setLeft(undefined);
  };

  const pickerWasOpen = useRef(false);
  useEffect(() => {
    const task = waiting.current;
    const settling =
      state.status === 'connecting' || state.status === 'signingIn';
    if (task && connectionFor(state, answers)) {
      waiting.current = undefined;
      void run(task);
    } else if (task && pickerWasOpen.current && !isPickerOpen && !settling) {
      // The visitor closed the window without connecting.
      letWaitingGo();
      end();
    }
    pickerWasOpen.current = isPickerOpen;
  }, [state, isPickerOpen]);

  useEffect(() => () => running.current?.abort(), []);

  const answering = connectionFor(state, answers);
  // What an account refused is no word about the one that replaced it.
  const outdated =
    failure?.refusal && answering && accountOf(answering) !== failure.account;

  return {
    start,
    stop,
    drop,
    status,
    problem: outdated ? undefined : failure?.text,
    /** Why the account refused: see `PlanOffer`. */
    refusal: outdated ? undefined : failure?.refusal,
    /** When the task began that runs now, as `performance.now()` tells it. */
    startedAt: status === 'running' ? startedAt : undefined,
    /** A task that waited when the page was left, once an AI can take it up. */
    left: status === 'idle' && answering ? left : undefined,
  };
};

/** What a page shows of a task, whoever starts and stops it. */
export type VisitorAiTask = Omit<
  ReturnType<typeof useVisitorAi>,
  'start' | 'stop' | 'drop'
>;
