import type {ProviderSession, Usage} from '@tensorpass/aiconnect';

export type Surface = 'Assistant' | 'Finder' | 'Kit planner' | 'Page';

export type TraceEntry = Readonly<{
  id: number;
  surface: Surface;
  name: string;
  detail?: string;
  status: 'running' | 'done' | 'failed';
  ms?: number;
  usage?: Usage;
}>;

const LIMIT = 100;
const EMPTY: ReadonlyArray<TraceEntry> = [];

let entries = EMPTY;
let lastId = 0;
const listeners = new Set<() => void>();

const publish = (next: ReadonlyArray<TraceEntry>) => {
  entries = next;
  listeners.forEach((listener) => listener());
};

const update = (id: number, change: Partial<TraceEntry>) =>
  publish(
    entries.map((entry) => (entry.id === id ? {...entry, ...change} : entry)),
  );

/** What AI Connect did in this tab. Kept in memory and sent nowhere. */
export const trace = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  read: () => entries,
  readOnServer: () => EMPTY,
  clear: () => publish(EMPTY),
};

/** Runs `work` as one entry. `describe` reads its result for that entry. */
export const traced = async <T>(
  started: Pick<TraceEntry, 'surface' | 'name' | 'detail'>,
  work: () => Promise<T>,
  describe: (result: T) => Partial<TraceEntry> = () => ({}),
): Promise<T> => {
  const id = ++lastId;
  const begun = performance.now();
  const elapsed = () => Math.round(performance.now() - begun);
  publish(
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

/** The same session, with each request to the model recorded. */
export const tracedSession = (
  session: ProviderSession,
  surface: Surface,
): ProviderSession => ({
  providerId: session.providerId,
  model: session.model,
  chat: (request) =>
    traced(
      {
        surface,
        name: request.options?.responseFormat
          ? 'Structured answer'
          : 'Model step',
      },
      () => session.chat(request),
      ({model, usage, message}) => {
        const asked = message.toolCalls?.map(({name}) => name).join(', ');
        return {usage, detail: asked ? `${model} asked for ${asked}` : model};
      },
    ),
});
