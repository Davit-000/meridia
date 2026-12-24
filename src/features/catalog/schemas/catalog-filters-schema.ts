import {z} from 'zod';

import {
  CATEGORIES,
  ENVIRONMENTS,
  MAX_PRICE_USD,
  MAX_WEIGHT_GRAMS,
} from '#/features/catalog/data/instruments';

/** Shared by the search tool and the finder. The descriptions are for the model. */
export const CatalogFiltersSchema = z.strictObject({
  query: z
    .string()
    .trim()
    .max(120)
    .optional()
    .describe(
      'English words to rank by, such as "wind" or "bearings at night". Leave out to list everything the filters allow.',
    ),
  category: z
    .enum(CATEGORIES)
    .optional()
    .describe('Leave out unless the visitor names a kind of instrument.'),
  environment: z
    .enum(ENVIRONMENTS)
    .optional()
    .describe(
      'Where the instrument will be used. alpine is mountains and ridges, freshwater is rivers and lakes, field is open ground.',
    ),
  maxPriceUsd: z
    .number()
    .int()
    .min(1)
    .max(10_000)
    .optional()
    .describe(
      `Highest price in US dollars. The dearest instrument costs ${MAX_PRICE_USD}.`,
    ),
  maxWeightGrams: z
    .number()
    .int()
    .min(1)
    .max(10_000)
    .optional()
    .describe(
      `Highest weight in grams. The heaviest instrument weighs ${MAX_WEIGHT_GRAMS}.`,
    ),
  batteryFree: z
    .boolean()
    .optional()
    .describe('true for instruments that need no battery.'),
  inStock: z
    .boolean()
    .optional()
    .describe('true to leave out instruments with no units to reserve.'),
});

const {shape} = CatalogFiltersSchema;

/** The same filters in the address. A value that makes no sense is dropped. */
export const CatalogSearchSchema = z.object({
  // The router reads a query of digits as a number.
  query: z.union([shape.query, z.number().transform(String)]).catch(undefined),
  category: shape.category.catch(undefined),
  environment: shape.environment.catch(undefined),
  maxPriceUsd: shape.maxPriceUsd.catch(undefined),
  maxWeightGrams: shape.maxWeightGrams.catch(undefined),
  batteryFree: shape.batteryFree.catch(undefined),
  inStock: shape.inStock.catch(undefined),
});
