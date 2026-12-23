import {expect, it} from 'vitest';

import {MARKS} from '#/features/catalog/data/chart-marks';
import {coastDistance, heightAt} from '#/features/catalog/utils/relief';

const at = (slug: string) => {
  const {x, y} = MARKS.find((mark) => mark.slug === slug)!;
  return heightAt(x, y);
};

it('tells land from sea', () => {
  expect(coastDistance(450, 250)).toBeGreaterThan(50);
  expect(coastDistance(60, 90)).toBeLessThan(-100);
  // The Tide Gauge Mini stands on the shore.
  expect(Math.abs(coastDistance(206, 288))).toBeLessThan(6);
});

it('is flat at sea and highest where the summit instruments are', () => {
  expect(heightAt(100, 300)).toBe(0);
  expect(at('summit-anemometer')).toBeGreaterThan(at('trail-barometer'));
  expect(at('trail-barometer')).toBeGreaterThan(at('soil-moisture-probe'));
  expect(at('tide-gauge-mini')).toBeLessThan(6);
});
