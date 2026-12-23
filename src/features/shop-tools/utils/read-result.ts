import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {isToolError} from '@tensorpass/aiconnect';

import {ToolResults} from '#/features/shop-tools/schemas/tool-schemas';

/** The value of a tool result, or null for a refusal and for no JSON. */
export const jsonIn = (result: string | null): unknown => {
  if (!result || isToolError(result)) return null;
  try {
    return JSON.parse(result);
  } catch {
    return null;
  }
};

/** What a search and a comparison have in common. */
const SeveralSchema = ToolResults.searchInstruments.pick({instruments: true});

/** The instruments that a tool result holds. Those of other tools hold none. */
export const instrumentsIn = (
  result: string | null,
): ReadonlyArray<InstrumentFacts> => {
  const json = jsonIn(result);
  const one = ToolResults.getInstrument.safeParse(json).data;
  return one
    ? [one.instrument]
    : (SeveralSchema.safeParse(json).data?.instruments ?? []);
};
