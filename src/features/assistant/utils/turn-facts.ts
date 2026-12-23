import type {ChatTurn} from '@tensorpass/aiconnect-react';

import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {instrumentsIn, jsonIn} from '#/features/shop-tools/utils/read-result';

type Answered = Pick<ChatTurn, 'answer' | 'tools'>;

/** Instruments the tools returned and the answer names, in its order. */
export const mentionedInstruments = ({answer, tools}: Answered) => {
  const found = new Map(
    tools
      .flatMap(({result}) => instrumentsIn(result))
      .map((item) => [item.slug, item]),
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
  return ToolResults.reserveKit.safeParse(jsonIn(activity.result)).data
    ?.reservation;
};
