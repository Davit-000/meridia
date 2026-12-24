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

/**
 * Gives the open page the state in which TensorPass offers free answers, with a
 * stand-in that answers. The tests have no site key, and TensorPass gives a
 * browser that a program drives no free answers, so nothing is asked of it. The
 * stand-in counts each request, as TensorPass does.
 */
export const offerFreeAnswers = (
  page: Page,
  offer: Readonly<{left: number | null; kit: ReadonlyArray<string>}>,
) =>
  page.evaluate(({left, kit}) => {
    type Client = {setState: (state: unknown) => void};
    type Fiber = {
      memoizedProps?: {client?: Client} | null;
      return?: Fiber | null;
    };
    const main = document.querySelector('main')!;
    const key = Object.keys(main).find((name) =>
      name.startsWith('__reactFiber$'),
    )!;
    let fiber = (main as unknown as Record<string, Fiber>)[key];
    while (fiber && !fiber.memoizedProps?.client) fiber = fiber.return!;
    const client = fiber!.memoizedProps!.client!;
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
                    const items = kit.map((slug) => ({slug, reason: 'Good.'}));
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
  }, offer);

type Refusing = Readonly<{
  /** The code of the refusal, as AI Connect gives it. */
  code: string;
  status: number;
  /** What TensorPass sends of its plans. None when it cannot be asked. */
  subscription?: 'none' | 'active';
}>;

/**
 * Gives the open page a TensorPass account that refuses every question. As in
 * `offerFreeAnswers`, nothing is asked of TensorPass, and its plans are made up.
 */
export const signInWithoutPlan = (page: Page, refusing: Refusing) =>
  page.evaluate(({code, status, subscription}) => {
    type Client = {
      setState: (state: unknown) => void;
      planAccess: () => unknown;
      disconnect: () => Promise<void>;
    };
    type Fiber = {
      memoizedProps?: {client?: Client} | null;
      return?: Fiber | null;
    };
    const main = document.querySelector('main')!;
    const key = Object.keys(main).find((name) =>
      name.startsWith('__reactFiber$'),
    )!;
    let fiber = (main as unknown as Record<string, Fiber>)[key];
    while (fiber && !fiber.memoizedProps?.client) fiber = fiber.return!;
    const client = fiber!.memoizedProps!.client!;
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
      session: {
        providerId: 'tensorpass',
        model: 'fast',
        chat: async () => {
          throw Object.assign(new Error('TensorPass: no'), {code, status});
        },
      },
    });
  }, refusing);
