import {z} from 'zod';

import {MAX_KIT_LINES} from '#/features/reservations/schemas/kit-schema';
import {shortText} from '#/integrations/ai-connect/tolerant-schema';

/**
 * What the model writes. The shop works out the points, the price and the end,
 * and `kitProblem` says how many instruments there may be.
 */
export const DuelKitSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().describe('slug exactly as in the list'),
        reason: shortText(240).describe(
          'One short sentence on why it is worth its place',
        ),
      }),
    )
    .describe(`The kit, of 1 to ${MAX_KIT_LINES} instruments`),
});

export type PackedKit = z.infer<typeof DuelKitSchema>['items'];
