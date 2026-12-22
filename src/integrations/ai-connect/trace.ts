import type {ProviderSession, Usage} from '@tensorpass/aiconnect';

import {createAtom} from '@tanstack/react-store';

export type TraceEntry = Readonly<{
  id: number;
  /** The part of the site that asked. */
  surface: string;
  name: string;
  detail?: string;
  status: 'running' | 'done' | 'failed';
  ms?: number;
  usage?: Usage;
}>;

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

/** The same session, with each request to the model recorded. */
export const tracedSession = (
  session: ProviderSession,
  surface: string,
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
