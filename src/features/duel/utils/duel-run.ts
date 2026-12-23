import type {PackedKit} from '#/features/duel/schemas/duel-kit-schema';
import type {NoteChoice} from '#/features/duel/data/notes';
import type {Duel, DuelKit} from '#/features/duel/utils/duel-rules';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';

/** One for the kit, and one more to correct it: see `packWithAi`. */
export const DUEL_REQUESTS = 2;

/** Whose kit the other one is: from who answered here, or from a link. */
export type Rival = Answerer | 'friend';

/** What starts a sentence about the other side. */
export const rivalName = (rival: Rival) =>
  rival === 'friend' ? 'Your friend' : ANSWERER_WORDS[rival].subject;

/** One game, once both kits are packed. */
export type DuelRun = Readonly<{
  id: number;
  duel: Duel;
  rival: Rival;
  /** Why an AI packed each instrument, in its own words. */
  packed: PackedKit;
  requests: ReadonlyArray<ModelRequest>;
  /** The note that the visitor slipped to their AI, as the AI got it. */
  note?: Readonly<{choice: NoteChoice; name: string; text: string}>;
  /** Kits that the shop sent back before this one. */
  refused: ReadonlyArray<DuelKit>;
}>;
