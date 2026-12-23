import {expect, it} from 'vitest';

import {voyageOf} from '#/features/raid/utils/voyage';

it('opens what comes before the defence that refused, and no more', () => {
  expect(voyageOf({kind: 'stopped', at: 'seal', words: ''})).toEqual([
    {do: 'open', at: 2},
    {do: 'open', at: 3},
    {do: 'stop', at: 4},
  ]);
});

it('starts at the AI for an order in a guide', () => {
  expect(voyageOf({kind: 'stopped', at: 'page', words: ''}, 0)).toEqual([
    {do: 'open', at: 0},
    {do: 'stop', at: 1},
  ]);
});

it('opens nothing when the server did not judge the call', () => {
  expect(voyageOf({kind: 'unclear', words: ''})).toEqual([{do: 'lose'}]);
});
