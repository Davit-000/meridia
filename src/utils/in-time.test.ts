import {expect, it} from 'vitest';

import {inTime} from '#/utils/in-time';

it.each([
  ['its value', async () => 'frost', 'frost'],
  ['nothing when it fails', () => Promise.reject(new Error('down')), null],
  ['nothing when it is late', () => new Promise(() => {}), null],
])('gives %s', async (_name, work, value) => {
  expect(await inTime<unknown>(work(), 10)).toBe(value);
});
