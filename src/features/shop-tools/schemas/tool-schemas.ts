import {z} from 'zod';

import {CatalogFiltersSchema} from '#/features/catalog/schemas/catalog-filters-schema';
import {CATEGORIES, ENVIRONMENTS} from '#/features/catalog/data/instruments';
import {KitItemsSchema} from '#/features/reservations/schemas/kit-schema';

/** The last three belong to the open page and never reach the server. */
export const TOOL = {
  searchInstruments: 'search_instruments',
  getInstrument: 'get_instrument',
  compareInstruments: 'compare_instruments',
  searchGuides: 'search_guides',
  getGuide: 'get_guide',
  listReservations: 'list_reservations',
  reserveKit: 'reserve_kit',
  cancelReservation: 'cancel_reservation',
  currentPage: 'get_current_page',
  openPage: 'open_page',
  tripConditions: 'get_trip_conditions',
} as const;

export const TOOL_TITLES: Record<string, string> = {
  [TOOL.searchInstruments]: 'Search the catalog',
  [TOOL.getInstrument]: 'Read an instrument',
  [TOOL.compareInstruments]: 'Compare instruments',
  [TOOL.searchGuides]: 'Search the guides',
  [TOOL.getGuide]: 'Read a guide',
  [TOOL.listReservations]: 'Read your reservations',
  [TOOL.reserveKit]: 'Reserve instruments',
  [TOOL.cancelReservation]: 'Cancel a reservation',
  [TOOL.currentPage]: 'Check the open page',
  [TOOL.openPage]: 'Open a page',
  [TOOL.tripConditions]: 'Read the path and its forecast',
};

const MAX_RESULTS = 8;

const slug = z.string().min(1).max(80);

const InstrumentFactsSchema = z.object({
  slug: z.string(),
  name: z.string(),
  url: z.string(),
  category: z.enum(CATEGORIES),
  environments: z.array(z.enum(ENVIRONMENTS)),
  summary: z.string(),
  priceUsd: z.number(),
  weightGrams: z.number(),
  batteryHours: z.number().describe('0 when the instrument needs no battery'),
  ipRating: z.string(),
  operatingC: z.array(z.number()).length(2),
  measures: z
    .string()
    .describe('What it reads, with range, resolution and accuracy'),
  available: z
    .number()
    .int()
    .describe('Units this visitor can still reserve, without those they hold'),
});

const GuideFactsSchema = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  url: z.string(),
});

const ReservationFactsSchema = z.object({
  id: z.string(),
  status: z.enum(['active', 'cancelled', 'expired']),
  items: z.array(z.object({slug: z.string(), quantity: z.number()})),
  totals: z.object({priceUsd: z.number(), weightGrams: z.number()}),
  createdAt: z.string(),
  expiresAt: z.string(),
});

export type InstrumentFacts = z.infer<typeof InstrumentFactsSchema>;
export type GuideFacts = z.infer<typeof GuideFactsSchema>;

export const ToolInputs = {
  searchInstruments: CatalogFiltersSchema.extend({
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_RESULTS)
      .optional()
      .describe(`At most ${MAX_RESULTS}. Defaults to 5.`),
  }),
  getInstrument: z.strictObject({
    slug: slug.describe('slug from search_instruments'),
  }),
  compareInstruments: z.strictObject({
    slugs: z
      .array(slug)
      .min(2)
      .max(4)
      .describe('Two to four slugs from search_instruments'),
  }),
  searchGuides: z.strictObject({
    query: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .describe('Words from the question, in English'),
  }),
  getGuide: z.strictObject({slug: slug.describe('slug from search_guides')}),
  listReservations: z.strictObject({}),
  // No defaults and no coercion: the approval token covers the arguments
  // exactly as they were sent.
  reserveKit: z.strictObject({items: KitItemsSchema}),
  cancelReservation: z.strictObject({
    id: z
      .string()
      .regex(/^MR-[A-Z2-9]{6}$/)
      .describe('Code from list_reservations, such as MR-7K2QXD'),
  }),
};

/** What the server sends and what the interface reads back. */
export const ToolResults = {
  searchInstruments: z.object({
    instruments: z.array(InstrumentFactsSchema),
    matches: z.number().int(),
  }),
  getInstrument: z.object({
    instrument: InstrumentFactsSchema,
    guides: z.array(GuideFactsSchema),
  }),
  compareInstruments: z.object({
    instruments: z.array(InstrumentFactsSchema),
    cheapest: z.string(),
    lightest: z.string(),
  }),
  searchGuides: z.object({guides: z.array(GuideFactsSchema)}),
  getGuide: z.object({
    guide: GuideFactsSchema.extend({steps: z.array(z.string())}),
  }),
  listReservations: z.object({
    reservations: z.array(ReservationFactsSchema),
  }),
  reserveKit: z.object({reservation: ReservationFactsSchema}),
  cancelReservation: z.object({reservation: ReservationFactsSchema}),
};
