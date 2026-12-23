import type {
  ChatEvent,
  ChatResponse,
  WalletChatParams,
  WalletLink,
  WalletProvider,
} from '@tensorpass/aiconnect';

import {WalletRequestError} from '@tensorpass/aiconnect';

import {
  SCRIPTED_MODEL,
  scriptedReply,
} from '#/features/scripted-demo/utils/scripted-model';
import {isPlanner} from '#/features/scripted-demo/utils/scripted-planner';

const PIECE_DELAY_MS = 16;
/** The rules take no time. Without a pause nobody could follow what they do. */
const PLANNER_DELAY_MS = 600;
const PROVIDER = 'Scripted demo';

const link = (connected: boolean): WalletLink =>
  connected
    ? {
        connected,
        providerName: PROVIDER,
        model: SCRIPTED_MODEL,
        reads: {image: false, pdf: false},
      }
    : {connected};

const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      {once: true},
    );
  });

const chat = async (
  params: WalletChatParams,
  onEvent?: (event: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<ChatResponse> => {
  signal?.throwIfAborted();
  onEvent?.({kind: 'start', providerName: PROVIDER, model: SCRIPTED_MODEL});
  const isDuel = params.options?.responseFormat?.name === 'duel_kit';
  if (isDuel || isPlanner(params.messages))
    await pause(PLANNER_DELAY_MS, signal);
  const {content, toolCalls} = scriptedReply(params);
  if (!params.options?.responseFormat) {
    for (const delta of content.match(/\s*\S+/g) ?? []) {
      await pause(PIECE_DELAY_MS, signal);
      onEvent?.({kind: 'text', delta});
    }
  }
  return {
    message: {role: 'assistant', content, ...(toolCalls && {toolCalls})},
    finishReason: toolCalls ? 'toolCalls' : 'stop',
    model: SCRIPTED_MODEL,
  };
};

/**
 * A wallet inside the page that speaks the protocol of the AI Wallet extension.
 * AI Connect cannot tell the difference, so everything above it runs for real.
 */
const createScriptedWallet = (): WalletProvider => {
  let connected = true;
  const listeners = new Set<(state: WalletLink) => void>();
  const connect = (next: boolean) => {
    connected = next;
    listeners.forEach((listener) => listener(link(connected)));
    return link(connected);
  };
  return {
    isAIWallet: true,
    host: 'extension',
    onLink(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async request(method, params, onEvent, signal) {
      switch (method) {
        case 'status':
          return link(connected);
        case 'connect':
          return connect(true);
        case 'disconnect':
          return connect(false);
        case 'chat':
          return chat(params as WalletChatParams, onEvent, signal);
        default:
          throw new WalletRequestError(
            `The scripted wallet has no method ${method}`,
            400,
          );
      }
    },
  };
};

export const announceScriptedWallet = () => {
  const detail = createScriptedWallet();
  const announce = () =>
    window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
  window.addEventListener('aiwallet:request', announce);
  announce();
};
