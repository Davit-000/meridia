import type {ProviderSession, Usage} from '@tensorpass/aiconnect';

import {createAtom} from '@tanstack/react-store';

export type TraceEntry = Readonly<{
  id: number;
  /** The part of the site that asked. */
  surface: string;
  name: string;
  detail?: string;
  /** `refused` is a check that did its work and found something. */
  status: 'running' | 'done' | 'failed' | 'refused';
  ms?: number;
  usage?: Usage;
}>;

const [STRUCTURED, STEP] = ['Structured answer', 'Model step'];

/** The names of the entries that are requests to a model. */
export const MODEL_STEPS: ReadonlyArray<string> = [STRUCTURED, STEP];

/** The name of an entry in which the site checked what a model wrote. */
export const SHOP_CHECK = 'Shop check';

const LIMIT = 100;

/** What AI Connect did in this tab. Kept in memory and sent nowhere. */
export const traceAtom = createAtom<ReadonlyArray<TraceEntry>>([]);

export const clearTrace = () => traceAtom.set([]);

const update = (id: number, change: Partial<TraceEntry>) =>
  traceAtom.set((entries) =>
    entries.map((entry) => (entry.id === id ? {...entry, ...change} : entry)),
  );

let lastId = 0;

/** Runs `work` as one entry. `describe` reads its result for that entry. */
export const traced = async <T>(
  started: Pick<TraceEntry, 'surface' | 'name' | 'detail'>,
  work: () => Promise<T>,
  describe: (result: T) => Partial<TraceEntry> = () => ({}),
): Promise<T> => {
  const id = ++lastId;
  const begun = performance.now();
  const elapsed = () => Math.round(performance.now() - begun);
  traceAtom.set((entries) =>
    [{...started, id, status: 'running' as const}, ...entries].slice(0, LIMIT),
  );
  try {
    const result = await work();
    update(id, {status: 'done', ms: elapsed(), ...describe(result)});
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    update(id, {status: 'failed', ms: elapsed(), detail});
    throw error;
  }
};

/** The same check of an answer, with what it found recorded. */
export const tracedCheck =
  <T>(surface: string, findProblem: (value: T) => string | null) =>
  (value: T) => {
    const begun = performance.now();
    const problem = findProblem(value);
    const entry: TraceEntry = {
      id: ++lastId,
      surface,
      name: SHOP_CHECK,
      detail: problem ?? 'accepted',
      status: problem ? 'refused' : 'done',
      ms: Math.round(performance.now() - begun),
    };
    traceAtom.set((entries) => [entry, ...entries].slice(0, LIMIT));
    return problem;
  };

/** One request to the model, reported when it goes out and when it is answered. */
export type ModelRequest = Readonly<{id: number; usage?: Usage}>;

let lastRequest = 0;

/** The same session, with each request to the model recorded. */
export const tracedSession = (
  session: ProviderSession,
  surface: string,
  onRequest?: (request: ModelRequest) => void,
): ProviderSession => ({
  providerId: session.providerId,
  model: session.model,
  chat: (request) =>
    traced(
      {
        surface,
        name: request.options?.responseFormat ? STRUCTURED : STEP,
      },
      async () => {
        const id = ++lastRequest;
        onRequest?.({id});
        const answer = await session.chat(request);
        onRequest?.({id, usage: answer.usage});
        return answer;
      },
      ({model, usage, message}) => {
        const asked = message.toolCalls?.map(({name}) => name).join(', ');
        return {usage, detail: asked ? `${model} asked for ${asked}` : model};
      },
    ),
});

/** A model that answered has read and written something. */
const isCounted = (usage?: Usage): usage is Usage =>
  usage !== undefined &&
  [usage.inputTokens, usage.outputTokens].every(
    (count) => Number.isFinite(count) && count > 0,
  );

/** What a run asked of the model. Tokens only when every request reports them. */
export const modelUse = (requests: ReadonlyArray<ModelRequest>) => {
  const used = requests.map(({usage}) => usage).filter(isCounted);
  if (used.length === 0 || used.length < requests.length) {
    return {requests: requests.length};
  }
  const sum = (kind: 'inputTokens' | 'outputTokens') =>
    used.reduce((total, usage) => total + usage[kind], 0);
  return {
    requests: requests.length,
    tokens: {input: sum('inputTokens'), output: sum('outputTokens')},
  };
};
