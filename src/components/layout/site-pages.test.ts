import {describe, expect, it} from 'vitest';

import {MENU, RESERVATIONS, menuEntryOf} from '#/components/layout/site-pages';

/** The names of the entries that are marked on a page. */
const markedOn = (path: string) =>
  [...MENU.flatMap(({pages}) => pages), RESERVATIONS]
    .filter(({to}) => to === menuEntryOf(path))
    .map(({name}) => name);

describe('the marked entry of the menu', () => {
  it.each([
    ['/', 'Play'],
    ['/challenge/aragats', 'Play'],
    ['/planner', 'Plan a kit'],
    ['/rob-the-shop', 'Rob us'],
    ['/catalog', 'Shop'],
    ['/instruments/ridge-altimeter', 'Shop'],
    ['/guides', 'Shop'],
    ['/guides/calibration', 'Shop'],
    ['/under-the-hood', 'Under the hood'],
    ['/reservations', 'Reservations'],
  ])('on %s is %s, and no other', (path, name) => {
    expect(markedOn(path)).toEqual([name]);
  });

  it('is none on a page for a few readers, or one that does not exist', () => {
    expect(markedOn('/for-tensorpass')).toEqual([]);
    expect(markedOn('/telescopes')).toEqual([]);
    expect(markedOn('/constructor')).toEqual([]);
  });
});

describe('the menu', () => {
  it('has what can be tried first, then the shop, then how it works', () => {
    expect(MENU.map(({pages}) => pages.map(({name}) => name))).toEqual([
      ['Play', 'Plan a kit', 'Rob us'],
      ['Shop'],
      ['Under the hood'],
    ]);
  });
});
