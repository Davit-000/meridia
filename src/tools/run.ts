import { CATEGORIES, ENVIRONMENTS, instrumentBySlug } from '../catalog/instruments.ts';
import { MAX_PRICE, searchCatalog } from '../catalog/search.ts';
import { docBySlug } from '../docs/pages.ts';
import { searchDocs } from '../docs/search.ts';
import { readText } from './args.ts';
import { GET_DOC, GET_INSTRUMENT, LIST_FILTERS, SEARCH_CATALOG, SEARCH_DOCS } from './definitions.ts';

export type ToolRun = { text: string } | { error: string };

function json(value: unknown): ToolRun {
  return { text: JSON.stringify(value) };
}

function requireSlug(args: Record<string, unknown>): { slug: string } | { error: string } {
  const slug = readText(args.slug, 'slug', 80);
  if ('error' in slug) {
    return slug;
  }
  if (!slug.text) {
    return { error: 'slug is required.' };
  }
  return { slug: slug.text };
}

export function listFilters(): ToolRun {
  return json({
    categories: CATEGORIES,
    environments: ENVIRONMENTS,
    maxPrice: MAX_PRICE,
    currency: 'USD',
  });
}

export function runTool(name: string, args: Record<string, unknown>): ToolRun {
  if (name === LIST_FILTERS) {
    return listFilters();
  }
  if (name === SEARCH_CATALOG) {
    const found = searchCatalog(args);
    return 'error' in found ? found : json(found.instruments);
  }
  if (name === GET_INSTRUMENT) {
    const slug = requireSlug(args);
    if ('error' in slug) {
      return slug;
    }
    const instrument = instrumentBySlug(slug.slug);
    return instrument ? json(instrument) : { error: 'No such instrument' };
  }
  if (name === SEARCH_DOCS) {
    const found = searchDocs(args);
    return 'error' in found ? found : json(found.docs);
  }
  if (name === GET_DOC) {
    const slug = requireSlug(args);
    if ('error' in slug) {
      return slug;
    }
    const page = docBySlug(slug.slug);
    return page ? json(page) : { error: 'No such doc' };
  }
  return { error: `Unknown tool ${name}` };
}
