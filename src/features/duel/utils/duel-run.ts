import type {PackedKit} from '#/features/duel/schemas/duel-kit-schema';
import type {Duel} from '#/features/duel/utils/duel-rules';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';

/** One for the kit, and one more to correct it: see `packWithAi`. */
export const DUEL_REQUESTS = 2;

/** One game, once both kits are packed. */
export type DuelRun = Readonly<{
  id: number;
  duel: Duel;
  /** Who packed the other kit. */
  answerer: Answerer;
  /** Why it packed each instrument, in its own words. */
  packed: PackedKit;
  requests: ReadonlyArray<ModelRequest>;
}>;
