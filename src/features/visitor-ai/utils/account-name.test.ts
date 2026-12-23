import {expect, it} from 'vitest';

import {accountName} from '#/features/visitor-ai/utils/account-name';

it('takes a name as the wallet gives it', () => {
  expect(accountName('Claude')).toBe('Claude');
  expect(accountName('Mistral Large (EU)')).toBe('Mistral Large (EU)');
  expect(accountName('<b>Claude</b>')).toBe('<b>Claude</b>');
});

it('keeps a name on one line, with nothing in it that cannot be seen', () => {
  expect(accountName('  Claude\n\tTeam ')).toBe('Claude Team');
  // A mark that turns the direction of the text around, and an empty one.
  expect(accountName('Cl\u202Eau\u200Bde')).toBe('Claude');
  // Marks piled up on one letter.
  expect(accountName(`Cla${'\u0301'.repeat(30)}ude`)).toHaveLength(8);
});

it('cuts a long name', () => {
  expect(accountName('Claude of the Institute of Geology')).toBe(
    'Claude of the Institute…',
  );
  // A sign of two halves is not cut in the middle.
  expect(accountName('🧭'.repeat(12) + 'a'.repeat(20))).toBe(
    `${'🧭'.repeat(12)}${'a'.repeat(11)}…`,
  );
});

it('has no name for what names no account', () => {
  expect(accountName('')).toBeUndefined();
  expect(accountName(' \u200B ')).toBeUndefined();
  expect(accountName('...')).toBeUndefined();
  // The wallet chooses an account for each answer, and does not say which.
  expect(accountName('Auto')).toBeUndefined();
});
