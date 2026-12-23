import type {ProviderSession} from '@tensorpass/aiconnect';
import type {TripSlug} from '#/features/trips/data/trips';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {DuelKitSchema} from '#/features/duel/schemas/duel-kit-schema';
import {kitProblem} from '#/features/duel/utils/duel-rules';
import {duelSheet} from '#/features/duel/utils/duel-sheet';
import {askForStructured} from '#/integrations/ai-connect/structured-answer';
import {tracedSession} from '#/integrations/ai-connect/trace';

/** One for the kit, and one more to correct it: see `askForStructured`. */
export const DUEL_REQUESTS = 2;

const PROMPT = `
You play a packing game against the visitor of a shop for field measuring instruments. Pack the kit that brings home the most points.
Both of you get the same sheet and the same limits. You do not see the visitor's kit, and they do not see yours.
Each instrument answers one question. It brings its points at every stop on the path, or only at the stops at water where the sheet says so.
Both kits are out from 15:00 to 06:00 on the worst night of ten years there, a real one. At the first stop that is colder than an instrument works in, it stops for good and brings nothing from there on.
If the sheet gives no temperatures for the stops, nobody has been told how cold it gets. Then judge that by the place and the height.
Pack each instrument at most once, and stay within the budget and the weight. With the same points, the cheaper kit wins.
`.trim();

type PackRequest = Readonly<{
  session: ProviderSession;
  place: TripSlug;
  nightIsKnown: boolean;
  signal: AbortSignal;
  onRequest: (request: ModelRequest) => void;
}>;

/** Has the visitor's AI pack its kit. The shop checks it by the same rules. */
export const packWithAi = async ({
  session,
  place,
  nightIsKnown,
  signal,
  onRequest,
}: PackRequest) => {
  const {items} = await askForStructured({
    session: tracedSession(session, 'Duel', onRequest),
    name: 'duel_kit',
    schema: DuelKitSchema,
    messages: [
      {role: 'system', content: PROMPT},
      {role: 'user', content: JSON.stringify(duelSheet(place, nightIsKnown))},
    ],
    findProblem: (kit) =>
      kitProblem(
        place,
        kit.items.map(({slug}) => slug),
      ),
    signal,
  });
  return items;
};
