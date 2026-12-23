import {z} from 'zod';

import {MAX_KIT_LINES} from '#/features/reservations/schemas/kit-schema';

/** What the model writes. The shop works out the points, the price and the end. */
export const DuelKitSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        slug: z.string().describe('slug exactly as in the list'),
        reason: z
          .string()
          .max(240)
          .describe('One short sentence on why it is worth its place'),
      }),
    )
    .min(1)
    .max(MAX_KIT_LINES),
});

export type PackedKit = z.infer<typeof DuelKitSchema>['items'];
