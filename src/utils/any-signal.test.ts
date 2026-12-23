import {afterEach, describe, expect, it, vi} from 'vitest';

import {anySignal, provideAnySignal} from '#/utils/any-signal';

const {any} = AbortSignal;

afterEach(() => {
  AbortSignal.any = any;
  vi.restoreAllMocks();
});

/** As in Safari before 17.4. */
const forgetAny = () =>
  Reflect.set(AbortSignal, 'any', undefined) || expect.fail();

describe.each([
  ['with the browser’s own', () => {}],
  ['without one', forgetAny],
])('anySignal %s', (_name, prepare) => {
  it('ends with the first that ends, for its reason', () => {
    prepare();
    const [one, two] = [new AbortController(), new AbortController()];
    const both = anySignal([one.signal, two.signal]);
    expect(both.aborted).toBe(false);

    two.abort('enough');

    expect(both.aborted).toBe(true);
    expect(both.reason).toBe('enough');
  });

  it('has ended already when one of them had', () => {
    prepare();
    const both = anySignal([
      new AbortController().signal,
      AbortSignal.abort('before'),
    ]);

    expect(both.aborted).toBe(true);
    expect(both.reason).toBe('before');
  });
});

it('gives it to a browser that has none, since AI Connect needs it too', () => {
  forgetAny();
  provideAnySignal();

  expect(AbortSignal.any([AbortSignal.abort('x')]).reason).toBe('x');
});
