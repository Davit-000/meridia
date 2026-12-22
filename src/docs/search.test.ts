import { describe, expect, it } from 'vitest';
import { searchDocs } from './search.ts';

describe('searchDocs', () => {
  it('finds a doc by a word in its body', () => {
    const found = searchDocs({ text: 'storm alarm' });
    expect('docs' in found && found.docs.map((doc) => doc.slug)).toEqual(['reading-the-ridge-altimeter']);
  });

  it('requires the search text', () => {
    expect(searchDocs({})).toMatchObject({ error: expect.stringContaining('text is required') });
  });
});
