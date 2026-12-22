import {expect, it} from 'vitest';

import {chartRoute} from '#/features/catalog/utils/chart-route';

const at = (slug: string, x: number, y = 0) => ({slug, x, y});

it('joins the marks in the order that makes the line shortest', () => {
  const route = chartRoute([at('c', 30), at('a', 0), at('d', 70), at('b', 10)]);

  expect(route.map(({slug}) => slug).join('')).toBe('abcd');
});

it('starts in the west, whatever order the marks came in', () => {
  const marks = [at('east', 90, 10), at('west', 10, 80), at('middle', 50, 40)];

  expect(chartRoute(marks)[0]?.slug).toBe('west');
  expect(chartRoute(marks.toReversed())[0]?.slug).toBe('west');
});

it('has nothing to join for one mark', () => {
  expect(chartRoute([at('a', 1)])).toHaveLength(1);
  expect(chartRoute([])).toEqual([]);
});
