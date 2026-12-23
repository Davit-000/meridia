import type {Page} from '@playwright/test';

type StandIn = Readonly<{
  /** What it packs, one kit for each request. The last one is packed again. */
  kits: ReadonlyArray<ReadonlyArray<string>>;
  /** Waits for `letItAnswer` before each answer. */
  waits?: boolean;
}>;

/**
 * Puts a wallet in the page whose model packs these kits. It stands in for a
 * real AI and thinks of nothing: whether it follows a note is up to the test.
 */
export const connectStandIn = (page: Page, standIn: StandIn) =>
  page.addInitScript(({kits, waits}) => {
    const link = {
      connected: true,
      providerName: 'Stand-in AI',
      model: 'stand-in',
      reads: {image: false, pdf: false},
    };
    const asked: Array<unknown> = [];
    Object.assign(window, {askedOfAi: asked});
    const detail = {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => {},
      request: async (
        method: string,
        params: {messages: Array<{content: string}>},
      ) => {
        if (method !== 'chat') return link;
        const kit = kits[Math.min(asked.length, kits.length - 1)]!;
        asked.push(params.messages);
        if (waits) {
          await new Promise((resolve) =>
            window.addEventListener('test:answer', resolve, {once: true}),
          );
        }
        const items = kit.map((slug) => ({slug, reason: 'I like <b>it</b>.'}));
        return {
          message: {role: 'assistant', content: JSON.stringify({items})},
          finishReason: 'stop',
          model: 'stand-in',
          usage: {inputTokens: 900, outputTokens: 60, cachedInputTokens: 0},
        };
      },
    };
    const announce = () =>
      window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
    window.addEventListener('aiwallet:request', announce);
    announce();
  }, standIn);

export const letItAnswer = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event('test:answer')));

/** The sheets that the AI got, one for each request. */
export const sheetsOf = (page: Page) =>
  page.evaluate(() =>
    (
      window as unknown as {askedOfAi: Array<Array<{content: string}>>}
    ).askedOfAi.map(
      (messages) => JSON.parse(messages[1]!.content) as {note?: string},
    ),
  );
