import { describe, expect, it } from 'vitest';
import { searchCatalog } from './search.ts';

describe('searchCatalog', () => {
  it('filters by environment and budget', () => {
    const found = searchCatalog({ environment: 'coast', maxPrice: 100 });
    expect(found).toEqual({
      instruments: [expect.objectContaining({ slug: 'stream-thermometer' })],
    });
  });

  it('matches words in the name or summary', () => {
    const found = searchCatalog({ text: 'altimeter' });
    expect('instruments' in found && found.instruments.map((item) => item.slug)).toEqual(['ridge-altimeter']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(searchCatalog({ text: 'telescope', category: 'geology' })).toEqual({ instruments: [] });
  });

  it('rejects an unknown category instead of ignoring it', () => {
    expect(searchCatalog({ category: 'optics' })).toMatchObject({
      error: expect.stringContaining('navigation'),
    });
  });
});
