import type {ProviderSession} from '@tensorpass/aiconnect';

import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {CatalogFiltersSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {
  askForStructured,
  inShape,
} from '#/integrations/ai-connect/structured-answer';
import {tracedSession} from '#/integrations/ai-connect/trace';

const FINDER_PROMPT = `
Turn what the visitor describes into filters for a catalog of field measuring instruments.
Set a filter only when the description says it or clearly implies it: a mountain route implies alpine, "no charging" implies batteryFree.
Put the quantity they want to measure in query, as one to four English words. Leave query out when they name no quantity.
`.trim();

/** The search tool refuses a filter it does not know. A model's extra one is dropped. */
const WishesSchema = CatalogFiltersSchema.strip();

/** The filters a description asks for, which the visitor then sees and can undo. */
export const findFilters = async (
  session: ProviderSession,
  description: string,
  signal: AbortSignal,
) => {
  const filters = await askForStructured({
    session: tracedSession(session, 'Finder'),
    name: 'catalog_filters',
    schema: WishesSchema,
    messages: [
      {role: 'system', content: `${FINDER_PROMPT}\n\n${inShape(WishesSchema)}`},
      {role: 'user', content: description},
    ],
    signal,
  });
  return withoutEmpty(filters);
};
