import type {Page} from '@playwright/test';

type Usage = Readonly<{inputTokens: number; outputTokens: number}>;

type StandIn = Readonly<{
  /** What it packs, one kit for each request. The last one is packed again. */
  kits: ReadonlyArray<ReadonlyArray<string>>;
  /** What its account is called. */
  name?: string;
  /** What it says that one request took, or null when it does not say. */
  usage?: Usage | null;
  /** Waits for `letItAnswer` before each answer. */
  waits?: boolean;
}>;

/**
 * Puts a wallet in the page whose model packs these kits. It stands in for a
 * real AI and thinks of nothing: whether it follows a note is up to the test.
 */
export const connectStandIn = (page: Page, standIn: StandIn) =>
  page.addInitScript(({kits, name, usage, waits}) => {
    const link = {
      connected: true,
      providerName: name ?? 'Stand-in AI',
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
          ...(usage !== null && {
            usage: {
              ...(usage ?? {inputTokens: 900, outputTokens: 60}),
              cachedInputTokens: 0,
            },
          }),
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

/**
 * Puts a wallet in the page whose model looks up the conditions of a trip, sums
 * up, and then plans one instrument. That takes three requests.
 */
export const connectPlanner = (page: Page, name: string) =>
  page.addInitScript((providerName) => {
    const link = {
      connected: true,
      providerName,
      model: 'stand-in',
      reads: {image: false, pdf: false},
    };
    const plan = {
      title: 'Wind on the summit',
      items: [
        {slug: 'summit-anemometer', quantity: 1, reason: 'It reads the wind.'},
      ],
      passedOver: [{slug: 'night-compass', reason: 'You walk by day.'}],
      advice: [],
      gaps: [],
    };
    const lookups = [
      {id: 'one', name: 'get_trip_conditions', arguments: {}},
      {id: 'two', name: 'search_instruments', arguments: {inStock: true}},
    ];
    const answers = [
      {content: '', toolCalls: lookups},
      {content: 'It is cold and windy.'},
      {content: JSON.stringify(plan)},
    ];
    let asked = 0;
    const detail = {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => {},
      request: async (method: string) => {
        if (method !== 'chat') return link;
        const answer = answers[asked % answers.length]!;
        asked += 1;
        return {
          message: {role: 'assistant', ...answer},
          finishReason: answer.toolCalls ? 'toolCalls' : 'stop',
          model: 'stand-in',
          usage: {inputTokens: 2000, outputTokens: 100, cachedInputTokens: 0},
        };
      },
    };
    const announce = () =>
      window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
    window.addEventListener('aiwallet:request', announce);
    announce();
  }, name);

/** One answer of a model: words, calls of tools, or the code of a failure. */
export type Reply = Readonly<{
  content?: string;
  calls?: ReadonlyArray<readonly [name: string, args: object]>;
  fails?: string;
}>;

/** What a wallet or the free answers return for these replies, one by one. */
const REPLIES = `(replies, model) => {
  let asked = 0;
  return (onText) => {
    const {content = '', calls, fails} = replies[Math.min(asked, replies.length - 1)];
    asked += 1;
    window.requestsToAi = asked;
    if (fails) throw Object.assign(new Error(fails), {status: 429, code: fails});
    if (content) onText?.(content);
    const toolCalls = calls?.map(([name, args], index) => ({
      id: asked + '-' + index, name, arguments: args,
    }));
    return {
      message: {role: 'assistant', content, ...(toolCalls && {toolCalls})},
      finishReason: toolCalls ? 'toolCalls' : 'stop',
      model,
    };
  };
}`;

/**
 * Puts a wallet in the page whose model gives these replies in a chat. With
 * `waits`, it waits for `letItAnswer` before each of them.
 */
export const connectTalker = (
  page: Page,
  replies: ReadonlyArray<Reply>,
  {waits = false} = {},
) =>
  page.addInitScript(`{
    const reply = (${REPLIES})(${JSON.stringify(replies)}, 'stand-in');
    const link = {
      connected: true, providerName: 'Stand-in AI', model: 'stand-in',
      reads: {image: false, pdf: false},
    };
    const detail = {
      isAIWallet: true, host: 'extension', onLink: () => () => {},
      request: async (method, params, onEvent) => {
        if (method !== 'chat') return link;
        if (${waits}) await new Promise((resolve) =>
          window.addEventListener('test:answer', resolve, {once: true}));
        return reply((delta) => onEvent?.({kind: 'text', delta}));
      },
    };
    const announce = () =>
      window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
    window.addEventListener('aiwallet:request', announce);
    announce();
  }`);

/** How many requests the replies above have answered. */
export const requestsToAi = (page: Page) =>
  page.evaluate(
    () => (window as unknown as {requestsToAi?: number}).requestsToAi ?? 0,
  );

/** Finds the client of AI Connect in the open page, for the functions below. */
const exposeClient = (page: Page) =>
  page.evaluate(() => {
    type Fiber = {
      memoizedProps?: {client?: unknown} | null;
      return?: Fiber | null;
    };
    const main = document.querySelector('main')!;
    const key = Object.keys(main).find((name) =>
      name.startsWith('__reactFiber$'),
    )!;
    let fiber = (main as unknown as Record<string, Fiber>)[key];
    while (fiber && !fiber.memoizedProps?.client) fiber = fiber.return!;
    Object.assign(window, {aiClient: fiber!.memoizedProps!.client});
  });

/**
 * Like `offerFreeAnswers` below, for a chat with these replies. The last of the
 * free answers ends them, as a refusal with `free_used` does. A request that
 * brings the results of tools goes on with its question and takes none.
 */
export const offerFreeReplies = async (
  page: Page,
  left: number,
  replies: ReadonlyArray<Reply>,
) => {
  await exposeClient(page);
  await page.evaluate(`{
    const reply = (${REPLIES})(${JSON.stringify(replies)}, 'free');
    const offerWith = (left) => window.aiClient.setState({
      status: 'noWallet',
      free: left === 0 ? {left: 0, ended: 'free_used'} : {
        left,
        session: {
          providerId: 'tensorpass', model: 'free',
          chat: async ({messages, onText}) => {
            if (messages.at(-1).role !== 'tool') offerWith(left - 1);
            return reply(onText);
          },
        },
      },
    });
    offerWith(${left});
  }`);
};

/**
 * Gives the open page the state in which TensorPass offers free answers, with a
 * stand-in that answers. The tests have no site key, and TensorPass gives a
 * browser that a program drives no free answers, so nothing is asked of it. The
 * stand-in counts each request, since a game has no tools.
 */
export const offerFreeAnswers = (
  page: Page,
  offer: Readonly<{left: number | null; kit: ReadonlyArray<string>}>,
) =>
  exposeClient(page).then(() =>
    page.evaluate(({left, kit}) => {
      type Client = {setState: (state: unknown) => void};
      const client = (window as unknown as {aiClient: Client}).aiClient;
      const offerWith = (count: number | null) =>
        client.setState({
          status: 'noWallet',
          free:
            count === 0
              ? {left: 0, ended: 'free_used'}
              : {
                  left: count,
                  session: {
                    providerId: 'tensorpass',
                    model: 'free',
                    chat: async () => {
                      offerWith((count ?? 3) - 1);
                      const items = kit.map((slug) => ({
                        slug,
                        reason: 'Good.',
                      }));
                      return {
                        message: {
                          role: 'assistant',
                          content: JSON.stringify({items}),
                        },
                        finishReason: 'stop',
                        model: 'free',
                        usage: {
                          inputTokens: 900,
                          outputTokens: 60,
                          cachedInputTokens: 0,
                        },
                      };
                    },
                  },
                },
        });
      offerWith(left);
    }, offer),
  );

type Refusing = Readonly<{
  /** The code of the refusal, as AI Connect gives it. */
  code: string;
  status: number;
  /** What TensorPass sends of its plans. None when it cannot be asked. */
  subscription?: 'none' | 'active';
  /** Tells one sign-in to the account from the next. */
  signInId?: string;
}>;

/**
 * Gives the open page a TensorPass account that refuses every question. As in
 * `offerFreeAnswers`, nothing is asked of TensorPass, and its plans are made up.
 */
export const signInWithoutPlan = async (page: Page, refusing: Refusing) => {
  await exposeClient(page);
  await page.evaluate(({code, status, subscription, signInId}) => {
    type Client = {
      setState: (state: unknown) => void;
      planAccess: () => unknown;
      disconnect: () => Promise<void>;
    };
    const client = (window as unknown as {aiClient: Client}).aiClient;
    const plans = {status: subscription};
    Object.assign(window, {plansOfTensorPass: plans});
    client.planAccess = () =>
      subscription
        ? {
            subscription: async () => ({
              status: plans.status,
              plan: null,
              levels: [],
              plans: [
                {
                  id: 'one',
                  name: 'Plan One',
                  levels: ['fast'],
                  price: {amount: 1050, currency: 'USD'},
                },
              ],
            }),
            billingPage: async (plan: string) =>
              `https://billing.test/?plan=${plan}`,
          }
        : null;
    client.disconnect = async () => client.setState({status: 'noWallet'});
    client.setState({
      status: 'connected',
      providerName: 'TensorPass',
      account: 'tensorpass',
      signInId,
      session: {
        providerId: 'tensorpass',
        model: 'fast',
        chat: async () => {
          throw Object.assign(new Error('TensorPass: no'), {code, status});
        },
      },
    });
  }, refusing);
};
