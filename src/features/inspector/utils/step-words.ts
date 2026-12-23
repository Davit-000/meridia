import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {MODEL_STEPS, SHOP_CHECK} from '#/integrations/ai-connect/trace';

const ASKED: Record<Answerer, string> = {
  own: 'Request to your AI',
  free: 'Request to the free AI',
  scripted: 'Request to the script',
};

/** Tools are named like_this. The other steps have words. */
export const isTool = (name: string) => /^[a-z]+(_[a-z]+)+$/.test(name);

const timeOf = (ms: number) =>
  ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;

/** One step of the trace in a few words: what it is, and how it went. */
export const stepWords = (
  {name, status, ms, usage}: TraceEntry,
  answerer: Answerer,
): Readonly<{what: string; how: string}> => {
  const what = MODEL_STEPS.includes(name)
    ? ASKED[answerer]
    : isTool(name)
      ? `Tool ${name}`
      : name;
  if (status === 'running') return {what, how: 'waiting'};
  if (status !== 'done') return {what, how: status};
  if (name === SHOP_CHECK) return {what, how: 'passed'};
  const time = ms === undefined ? 'done' : timeOf(ms);
  const tokens = usage && usage.inputTokens + usage.outputTokens;
  return {
    what,
    how: tokens ? `${time}, ${tokens.toLocaleString('en-US')} tokens` : time,
  };
};
