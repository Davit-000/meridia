import { DOC_PAGES, type DocPage } from './pages.ts';
import { readLimit, readText } from '../tools/args.ts';

export const MAX_DOC_LIMIT = 5;
export const DEFAULT_DOC_LIMIT = 3;

export interface DocHit {
  slug: string;
  title: string;
  summary: string;
}

export type DocSearch = { docs: DocHit[] } | { error: string };

function hitOf(page: DocPage): DocHit {
  return { slug: page.slug, title: page.title, summary: page.summary };
}

export function searchDocs(args: Record<string, unknown>): DocSearch {
  const text = readText(args.text, 'text', 80);
  if ('error' in text) {
    return text;
  }
  if (!text.text) {
    return { error: 'text is required. Pass the words the visitor used.' };
  }
  const limit = readLimit(args.limit, DEFAULT_DOC_LIMIT, MAX_DOC_LIMIT);
  if ('error' in limit) {
    return limit;
  }
  const needle = text.text.toLowerCase();
  const docs = DOC_PAGES.filter((page) => (
    `${page.title} ${page.summary} ${page.body}`.toLowerCase().includes(needle)
  )).slice(0, limit.limit).map(hitOf);
  return { docs };
}
