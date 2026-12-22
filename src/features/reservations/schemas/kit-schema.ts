import {z} from 'zod';

export const MAX_KIT_LINES = 6;

export const QuantitySchema = z.number().int().min(1).max(3);

export const KitItemsSchema = z
  .array(
    z.strictObject({
      slug: z.string().min(1).max(80).describe('slug from search_instruments'),
      quantity: QuantitySchema,
    }),
  )
  .min(1)
  .max(MAX_KIT_LINES);
