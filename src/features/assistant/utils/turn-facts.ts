import type {ChatTurn, ToolActivity} from '@tensorpass/aiconnect-react';
import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {isToolError} from '@tensorpass/aiconnect';

import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';

type Answered = Pick<ChatTurn, 'answer' | 'tools'>;

const jsonOf = ({result}: ToolActivity): unknown => {
  if (!result || isToolError(result)) return null;
  try {
    return JSON.parse(result);
  } catch {
    return null;
  }
};

const instrumentsOf = (activity: ToolActivity): Array<InstrumentFacts> => {
  const json = jsonOf(activity);
  switch (activity.call.name) {
    case TOOL.searchInstruments:
      return (
        ToolResults.searchInstruments.safeParse(json).data?.instruments ?? []
      );
    case TOOL.compareInstruments:
      return (
        ToolResults.compareInstruments.safeParse(json).data?.instruments ?? []
      );
    case TOOL.getInstrument: {
      const found = ToolResults.getInstrument.safeParse(json);
      return found.success ? [found.data.instrument] : [];
    }
    default:
      return [];
  }
};

/** Instruments the tools returned and the answer names, in its order. */
export const mentionedInstruments = ({answer, tools}: Answered) => {
  const found = new Map(
    tools.flatMap(instrumentsOf).map((item) => [item.slug, item]),
  );
  const text = answer.toLowerCase();
  return [...found.values()]
    .map((item) => ({item, at: text.indexOf(item.name.toLowerCase())}))
    .filter(({at}) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({item}) => item);
};

export const reservationMade = ({tools}: Pick<Answered, 'tools'>) => {
  const activity = tools.findLast(({call}) => call.name === TOOL.reserveKit);
  if (!activity) return undefined;
  return ToolResults.reserveKit.safeParse(jsonOf(activity)).data?.reservation;
};
