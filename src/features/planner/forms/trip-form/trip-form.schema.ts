import {z} from 'zod';

import {TRIP_SLUGS} from '#/features/trips/data/trips';

export const TripSchema = z.object({
  place: z.enum(TRIP_SLUGS),
  description: z
    .string()
    .trim()
    .min(8, 'Say what you need to find out')
    .max(800),
  days: z.number('Enter the number of days').int().min(1).max(60),
  budgetUsd: z.number().min(20, 'Enter at least $20').max(10_000).optional(),
  maxWeightGrams: z
    .number()
    .min(30, 'Enter at least 30 g')
    .max(20_000)
    .optional(),
});

export type Trip = z.infer<typeof TripSchema>;
