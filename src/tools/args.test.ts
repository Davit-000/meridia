import { describe, expect, it } from 'vitest';
import { readEnum, readLimit, readNumber, readText } from './args.ts';

describe('readText', () => {
  it('trims text and treats a missing value as empty', () => {
    expect(readText('  ridge  ', 'text', 80)).toEqual({ text: 'ridge' });
    expect(readText(undefined, 'text', 80)).toEqual({ text: '' });
  });

  it('rejects a non-string and a string that is too long', () => {
    expect(readText(12, 'text', 80)).toMatchObject({ error: expect.stringContaining('must be text') });
    expect(readText('abcd', 'text', 3)).toMatchObject({ error: expect.stringContaining('at most 3') });
  });
});

describe('readEnum', () => {
  it('accepts a known value and ignores case', () => {
    expect(readEnum('Alpine', 'environment', ['alpine', 'coast'])).toEqual({ value: 'alpine' });
  });

  it('rejects a value outside the list', () => {
    expect(readEnum('desert', 'environment', ['alpine', 'coast'])).toMatchObject({
      error: expect.stringContaining('alpine, coast'),
    });
  });
});

describe('readNumber', () => {
  it('accepts a number written as text', () => {
    expect(readNumber('120', 'maxPrice', { min: 1, max: 310 })).toEqual({ value: 120 });
  });

  it('rejects a value outside the bounds', () => {
    expect(readNumber(0, 'maxPrice', { min: 1, max: 310 })).toMatchObject({
      error: expect.stringContaining('between 1 and 310'),
    });
  });
});

describe('readLimit', () => {
  it('uses the fallback when the limit is left out', () => {
    expect(readLimit(undefined, 4, 8)).toEqual({ limit: 4 });
  });
});
