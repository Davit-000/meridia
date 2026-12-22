import { describe, expect, it } from 'vitest';
import { GET_DOC, GET_INSTRUMENT, LIST_FILTERS, SEARCH_CATALOG } from './definitions.ts';
import { runTool } from './run.ts';

describe('runTool', () => {
  it('lists the filters a search accepts', () => {
    const ran = runTool(LIST_FILTERS, {});
    expect('text' in ran && JSON.parse(ran.text)).toMatchObject({
      categories: expect.arrayContaining(['navigation', 'marine']),
      environments: expect.arrayContaining(['alpine', 'coast']),
      currency: 'USD',
    });
  });

  it('returns catalog JSON the cards can parse', () => {
    const ran = runTool(SEARCH_CATALOG, { category: 'weather', limit: 2 });
    expect('text' in ran && JSON.parse(ran.text)).toEqual([
      expect.objectContaining({ slug: 'trail-barometer' }),
      expect.objectContaining({ slug: 'canopy-hygrometer' }),
    ]);
  });

  it('returns a tool error for an unknown slug', () => {
    expect(runTool(GET_INSTRUMENT, { slug: 'missing' })).toEqual({ error: 'No such instrument' });
    expect(runTool(GET_DOC, { slug: 'missing' })).toEqual({ error: 'No such doc' });
  });

  it('rejects an unknown tool name', () => {
    expect(runTool('delete_catalog', {})).toEqual({ error: 'Unknown tool delete_catalog' });
  });
});
