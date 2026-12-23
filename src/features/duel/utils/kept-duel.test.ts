import {afterEach, expect, it, vi} from 'vitest';

import {keptDuel} from '#/features/duel/utils/kept-duel';

const withStorage = (kept: unknown) =>
  vi.stubGlobal('sessionStorage', {getItem: () => JSON.stringify(kept)});

afterEach(() => vi.unstubAllGlobals());

it('keeps the kits of a tab that was at the planner, once a part of the game', () => {
  withStorage({
    screen: 'plan',
    kits: {aragats: ['night-compass']},
    seen: ['hornisgrinde'],
  });

  expect(keptDuel()).toEqual({
    screen: 'start',
    kits: {aragats: ['night-compass']},
    seen: ['hornisgrinde'],
  });
});

it('starts afresh with what it cannot read', () => {
  withStorage({kits: 'none'});

  expect(keptDuel()).toEqual({screen: 'start', kits: {}, seen: []});
});
