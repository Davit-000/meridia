import { CATEGORIES, ENVIRONMENTS, INSTRUMENTS, type Category, type Environment, type Instrument } from './instruments.ts';
import { readEnum, readLimit, readNumber, readText } from '../tools/args.ts';

export const MAX_CATALOG_LIMIT = 8;
export const DEFAULT_CATALOG_LIMIT = 4;
export const MAX_PRICE = Math.max(...INSTRUMENTS.map((instrument) => instrument.price));

export interface CatalogQuery {
  text: string;
  category: Category | null;
  environment: Environment | null;
  maxPrice: number | null;
  limit: number;
}

export type CatalogSearch = { instruments: Instrument[] } | { error: string };

export function parseCatalogQuery(args: Record<string, unknown>): CatalogQuery | { error: string } {
  const text = readText(args.text, 'text', 80);
  if ('error' in text) {
    return text;
  }
  const category = readEnum(args.category, 'category', CATEGORIES);
  if ('error' in category) {
    return category;
  }
  const environment = readEnum(args.environment, 'environment', ENVIRONMENTS);
  if ('error' in environment) {
    return environment;
  }
  const maxPrice = readNumber(args.maxPrice, 'maxPrice', { min: 1, max: MAX_PRICE });
  if ('error' in maxPrice) {
    return maxPrice;
  }
  const limit = readLimit(args.limit, DEFAULT_CATALOG_LIMIT, MAX_CATALOG_LIMIT);
  if ('error' in limit) {
    return limit;
  }
  return {
    text: text.text.toLowerCase(),
    category: category.value,
    environment: environment.value,
    maxPrice: maxPrice.value,
    limit: limit.limit,
  };
}

function matchesText(instrument: Instrument, text: string): boolean {
  if (!text) {
    return true;
  }
  const haystack = `${instrument.name} ${instrument.summary} ${instrument.category} ${instrument.environments.join(' ')}`;
  return haystack.toLowerCase().includes(text);
}

export function searchCatalog(args: Record<string, unknown>): CatalogSearch {
  const query = parseCatalogQuery(args);
  if ('error' in query) {
    return query;
  }
  const instruments = INSTRUMENTS.filter((instrument) => (
    matchesText(instrument, query.text)
    && (!query.category || instrument.category === query.category)
    && (!query.environment || instrument.environments.includes(query.environment))
    && (query.maxPrice === null || instrument.price <= query.maxPrice)
  )).slice(0, query.limit);
  return { instruments };
}
