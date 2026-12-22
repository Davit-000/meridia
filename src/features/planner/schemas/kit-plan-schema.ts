import {z} from 'zod';

import {
  MAX_KIT_LINES,
  QuantitySchema,
} from '#/features/reservations/schemas/kit-schema';

const line = z.string().max(240);

/** What the model writes. It gives no prices or totals: the shop adds them. */
export const KitPlanSchema = z.strictObject({
  title: z
    .string()
    .min(1)
    .max(80)
    .describe('A short name for the kit, such as "Two-day tide pool survey"'),
  items: z
    .array(
      z.strictObject({
        slug: z.string().describe('slug exactly as a search returned it'),
        quantity: QuantitySchema,
        reason: line.describe(
          'One sentence on what this instrument does on this trip',
        ),
      }),
    )
    .max(MAX_KIT_LINES)
    .describe('The kit. Empty when nothing the shop has suits the trip.'),
  passedOver: z
    .array(
      z.strictObject({
        slug: z.string(),
        reason: line.describe('One sentence on why it stays behind'),
      }),
    )
    .max(8)
    .optional()
    .describe('Instruments a search returned that are not in the kit'),
  advice: z
    .array(line)
    .max(4)
    .describe('Practical steps taken from the guides'),
  gaps: z
    .array(line)
    .max(3)
    .describe(
      'What the trip needs that the shop does not sell. Empty when nothing is missing.',
    ),
});

export type KitPlan = z.infer<typeof KitPlanSchema>;
