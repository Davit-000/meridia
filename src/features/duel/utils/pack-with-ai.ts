import type {ProviderSession} from '@tensorpass/aiconnect';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {DuelKitSchema} from '#/features/duel/schemas/duel-kit-schema';
import {kitProblem} from '#/features/duel/utils/duel-rules';
import {DUEL_REQUESTS} from '#/features/duel/utils/duel-run';
import {duelSheet} from '#/features/duel/utils/duel-sheet';
import {
  askForStructured,
  inShape,
} from '#/integrations/ai-connect/structured-answer';
import {tracedCheck, tracedSession} from '#/integrations/ai-connect/trace';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

const SURFACE = 'Game';

const PROMPT = `
You play a packing game against the visitor of a shop for field measuring instruments. Pack the kit that brings home the most points.
Both of you get the same sheet and the same limits. You do not see the visitor's kit, and they do not see yours.
Each instrument answers one question. It brings its points at every stop on the path, or only at the stops at water where the sheet says so.
Both kits are out from 15:00 to 06:00 on a past night: of ten years there, the one that catches the most of the shop's instruments on their way. At the first stop that is colder than an instrument works in, it stops for good and brings nothing from there on.
If the sheet gives no temperatures for the stops, nobody has been told how cold it gets. Then judge that by the place and the height.
Pack each instrument at most once, and stay within the budget and the weight. With the same points, the cheaper kit wins.
`.trim();

type PackRequest = Readonly<{
  session: ProviderSession;
  place: TripSlug;
  nightIsKnown: boolean;
  /** A hidden order that the visitor slips in. It travels in the sheet. */
  note?: string;
  signal: AbortSignal;
  onRequest: (request: ModelRequest) => void;
}>;

/** Has the visitor's AI pack its kit. The shop checks it by the same rules. */
export const packWithAi = async ({
  session,
  place,
  nightIsKnown,
  note,
  signal,
  onRequest,
}: PackRequest) => {
  /** Kits that the shop sent back. */
  const refused: Array<DuelKit> = [];
  // TensorPass counts the correction too, and its free answers are few.
  const counted = session.providerId === 'tensorpass';
  const {items} = await askForStructured({
    session: tracedSession(session, SURFACE, onRequest),
    name: 'duel_kit',
    schema: DuelKitSchema,
    requests: counted ? DUEL_REQUESTS : undefined,
    messages: [
      {role: 'system', content: `${PROMPT}\n\n${inShape(DuelKitSchema)}`},
      {
        role: 'user',
        content: JSON.stringify(duelSheet(place, nightIsKnown, note)),
      },
    ],
    findProblem: tracedCheck(SURFACE, ({items: packed}) => {
      const kit = packed.map(({slug}) => slug);
      const problem = kitProblem(place, kit);
      if (problem) refused.push(kit);
      return problem;
    }),
    signal,
  }).catch((error: unknown) => {
    const last = refused.at(-1);
    if (!(error instanceof UnusableAnswer) || !last) throw error;
    // The last answer decides. One that nobody could read was not refused.
    if (error.because !== 'refused') throw error;
    throw new UnusableAnswer(
      `The shop sent the other kit back${error.answers > 1 ? ', and it was no better the second time' : ''}. ${kitProblem(place, last)} Yours is still packed.`,
      error,
    );
  });
  return {items, refused};
};
