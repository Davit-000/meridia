import {expect, it} from 'vitest';

import {FLAT, project} from '#/features/trips/drawings/relief-camera';

it('draws the flat chart exactly where the printed one is', () => {
  expect(project(FLAT, 206, 288, 0)).toMatchObject({x: 206, y: 288});
  expect(project(FLAT, 640, 60, 0)).toMatchObject({x: 640, y: 60});
});

it('lifts heights up the page once the chart is tilted', () => {
  const tilted = {...FLAT, tilt: 0.9, relief: 1};
  const ground = project(tilted, 460, 178, 0);
  const summit = project(tilted, 460, 178, 90);

  expect(summit.y).toBeLessThan(ground.y - 40);
});

it('shows what is in the south as nearer', () => {
  const tilted = {...FLAT, tilt: 0.9};

  expect(project(tilted, 360, 480, 0).scale).toBeGreaterThan(
    project(tilted, 360, 60, 0).scale,
  );
});

it('keeps the place it looks at in the middle, however it turns', () => {
  const turned = {...FLAT, x: 206, y: 288, yaw: 0.7, tilt: 0.8, zoom: 1.5};
  const {x, y} = project(turned, 206, 288, 0);

  expect(x).toBeCloseTo(360);
  expect(y).toBeCloseTo(270);
});
