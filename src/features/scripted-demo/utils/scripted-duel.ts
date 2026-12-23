import type {ChatMessage} from '@tensorpass/aiconnect';
import type {PackedKit} from '#/features/duel/schemas/duel-kit-schema';

import {SheetSchema} from '#/features/duel/utils/duel-sheet';
import {RULE_REASON, packByRules} from '#/features/duel/utils/pack-by-rules';
import {textOf} from '#/features/scripted-demo/utils/scripted-round';

/** The kit of the fixed rules, from the same sheet that a model would get. */
export const duelKitFor = (messages: Array<ChatMessage>): PackedKit => {
  const sheet = messages.find(({role}) => role === 'user');
  const {place, stops} = SheetSchema.parse(
    JSON.parse(sheet ? textOf(sheet) : '{}'),
  );
  const known = stops.flatMap(({degreesC}) => degreesC ?? []);
  const kit = packByRules(
    place,
    known.length > 0 ? Math.min(...known) : undefined,
  );
  return kit.map((slug) => ({slug, reason: RULE_REASON}));
};
