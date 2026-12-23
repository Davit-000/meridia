import {expect, it} from 'vitest';

import {ATTACK_IDS, nextAttack} from '#/features/raid/data/attacks';

it('sends a thief who fooled the AI past the page', () => {
  expect(nextAttack('bottle', new Set(['bottle']))).toBe('empty');
});

it('comes round to what was skipped, and then to an end', () => {
  expect(nextAttack('twice', new Set(['twice', 'stranger', 'bottle']))).toBe(
    'empty',
  );
  expect(nextAttack('twice', new Set(ATTACK_IDS))).toBeUndefined();
});
