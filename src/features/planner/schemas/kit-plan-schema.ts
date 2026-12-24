import {z} from 'zod';

import {
  MAX_KIT_LINES,
  MOST_UNITS,
} from '#/features/reservations/schemas/kit-schema';
import {shortList, shortText} from '#/integrations/ai-connect/tolerant-schema';

const line = shortText(240);

/**
 * What the model writes. It gives no prices or totals: the shop adds them. Words
 * may be cut when they are too long, and never an instrument or a quantity:
 * `planProblem` says what the shop does not give out.
 */
export const KitPlanSchema = z.object({
  title: shortText(80)
    .refine((title) => title.trim() !== '', 'It needs a name')
    .describe('A short name for the kit, such as "Two-day tide pool survey"'),
  items: z
    .array(
      z.object({
        slug: z.string().describe('slug exactly as a search returned it'),
        quantity: z.number().int().min(1).describe(`1 to ${MOST_UNITS}`),
        reason: line.describe(
          'One sentence on what this instrument does on this trip',
        ),
      }),
    )
    .describe(
      `The kit, of ${MAX_KIT_LINES} instruments at most. Empty when nothing the shop has suits the trip.`,
    ),
  passedOver: shortList(
    z.object({
      slug: z.string(),
      reason: line.describe('One sentence on why it stays behind'),
    }),
    8,
  )
    .optional()
    .describe('Instruments a search returned that are not in the kit'),
  advice: shortList(line, 4)
    .default([])
    .describe(
      'Practical steps taken from the guides that you read. Empty when you read none.',
    ),
  gaps: shortList(line, 3)
    .default([])
    .describe(
      'What the trip needs that the shop does not sell. Empty when nothing is missing.',
    ),
});

export type KitPlan = z.infer<typeof KitPlanSchema>;
