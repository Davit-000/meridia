import {expect, it} from 'vitest';

import {rivalName} from '#/features/duel/utils/duel-run';

const by = (name: string) => ({name, free: false, counted: false});

it('calls the AI by the name of the visitor’s account', () => {
  expect(rivalName({rival: 'own', by: by('Claude')})).toBe('Your Claude');
  expect(rivalName({rival: 'own', by: by('Auto')})).toBe('Your AI');
  expect(rivalName({rival: 'own'})).toBe('Your AI');
});

it('keeps the names of the others, whatever their wallet says', () => {
  const free = {name: 'TensorPass', free: true, counted: true};
  expect(rivalName({rival: 'free', by: free})).toBe('The free AI');
  expect(rivalName({rival: 'scripted', by: by('Scripted demo')})).toBe(
    'The script',
  );
  expect(rivalName({rival: 'friend'})).toBe('Your friend');
});
