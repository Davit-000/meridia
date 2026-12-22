import type { ToolDefinition } from '@tensorpass/aiconnect';
import { CATEGORIES, ENVIRONMENTS } from '../catalog/instruments.ts';
import { MAX_CATALOG_LIMIT, MAX_PRICE } from '../catalog/search.ts';
import { MAX_DOC_LIMIT } from '../docs/search.ts';

export const LIST_FILTERS = 'list_filters';
export const SEARCH_CATALOG = 'search_catalog';
export const GET_INSTRUMENT = 'get_instrument';
export const SEARCH_DOCS = 'search_docs';
export const GET_DOC = 'get_doc';

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

export const TOOL_LABELS: Record<string, string> = {
  [LIST_FILTERS]: 'Reading the catalog filters',
  [SEARCH_CATALOG]: 'Searching instruments',
  [GET_INSTRUMENT]: 'Opening an instrument',
  [SEARCH_DOCS]: 'Searching the docs',
  [GET_DOC]: 'Opening a doc',
};

export const SITE_TOOLS: ToolDefinition[] = [
  {
    name: LIST_FILTERS,
    title: 'Catalog filters',
    description: 'The values search_catalog accepts: categories, environments, and the price ceiling. '
      + 'Call this once before a filtered search.',
    annotations: READ_ONLY,
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: SEARCH_CATALOG,
    title: 'Search instruments',
    description: 'Search the instruments Meridian sells. Send only the filters the visitor asked for, '
      + 'since each one narrows the results. Category and environment values come from list_filters. '
      + `Returns at most ${MAX_CATALOG_LIMIT} instruments. If nothing matches, relax a filter.`,
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          maxLength: 80,
          description: 'Words searched in the name, summary, category, and environments. Leave it out for any text.',
        },
        category: {
          type: 'string',
          enum: [...CATEGORIES],
          description: 'Category slug from list_filters. Leave it out when the visitor names no category.',
        },
        environment: {
          type: 'string',
          enum: [...ENVIRONMENTS],
          description: 'Environment slug from list_filters, such as alpine or coast. Leave it out for any place.',
        },
        maxPrice: {
          type: 'number',
          minimum: 1,
          maximum: MAX_PRICE,
          description: 'Highest price in US dollars. Leave it out when the visitor names no budget.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: MAX_CATALOG_LIMIT,
          description: `How many instruments to return. Defaults to 4, at most ${MAX_CATALOG_LIMIT}.`,
        },
      },
    },
  },
  {
    name: GET_INSTRUMENT,
    title: 'Instrument details',
    description: 'Everything Meridian publishes about one instrument: price, stock, weight, battery, '
      + 'environments, and summary. Use the slug returned by search_catalog.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', maxLength: 80, description: 'slug from search_catalog' },
      },
      required: ['slug'],
    },
  },
  {
    name: SEARCH_DOCS,
    title: 'Search docs',
    description: 'Search Meridian field notes and shop docs. Use this for calibration, batteries, '
      + 'shipping, and how to read an instrument. If nothing matches, try fewer words.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', maxLength: 80, description: 'Words from the visitor question' },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: MAX_DOC_LIMIT,
          description: `How many docs to return. Defaults to 3, at most ${MAX_DOC_LIMIT}.`,
        },
      },
      required: ['text'],
    },
  },
  {
    name: GET_DOC,
    title: 'Doc details',
    description: 'The full text of one doc. Use the slug returned by search_docs.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', maxLength: 80, description: 'slug from search_docs' },
      },
      required: ['slug'],
    },
  },
];

export const SYSTEM_PROMPT = [
  'You are the guide for Meridian Instruments, a shop that sells field instruments.',
  'Answer only from this site. Call list_filters once when a question depends on category, environment, or price.',
  'Then call search_catalog for instruments, or search_docs for calibration, batteries, shipping, and how to use a tool.',
  'Call get_instrument or get_doc when the visitor asks about one item.',
  'Recommend only instruments and docs the tools returned. Give each instrument its exact name as returned.',
  'When a search returns nothing, relax one filter and search again.',
  'If the catalog cannot answer, say so. Answer briefly, in the visitor\'s language.',
].join(' ');
