import type {WalletChatParams} from '@tensorpass/aiconnect';
import type {Reply} from '#/features/scripted-demo/utils/scripted-round';

import {filtersIn} from '#/features/scripted-demo/utils/read-wishes';
import {assistantTurn} from '#/features/scripted-demo/utils/scripted-assistant';
import {duelKitFor} from '#/features/scripted-demo/utils/scripted-duel';
import {
  isPlanner,
  planFor,
  plannerTurn,
} from '#/features/scripted-demo/utils/scripted-planner';
import {Round, say} from '#/features/scripted-demo/utils/scripted-round';

export const SCRIPTED_MODEL = 'rules, not a model';

/**
 * Stands in for a model with plain rules: it reads the question, asks for tools
 * and writes its answer from what they returned.
 */
export const scriptedReply = ({
  messages,
  tools,
  options,
}: WalletChatParams): Reply => {
  const format = options?.responseFormat?.name;
  if (format === 'catalog_filters') {
    return say(JSON.stringify(filtersIn(new Round(messages).question)));
  }
  if (format === 'kit_plan') {
    return say(JSON.stringify(planFor(messages)));
  }
  if (format === 'duel_kit') {
    return say(JSON.stringify({items: duelKitFor(messages)}));
  }
  const round = new Round(messages);
  if (!tools?.length) {
    return say(
      round.results.length > 0
        ? 'That is what the shop returned.'
        : 'Ask about an instrument, a guide or a reservation.',
    );
  }
  return isPlanner(messages) ? plannerTurn(round) : assistantTurn(round);
};
