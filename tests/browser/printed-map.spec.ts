import type {Page} from '@playwright/test';

import {expect, map, test, testWithAi} from './site';

// These tests run without 3D, so what they see is the printed map.

type Box = Readonly<{
  name: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}>;

/** Where the names of the stops are, without those that had no room. */
const namesOn = (page: Page) =>
  map(page).evaluate((element) => {
    const boxOf = (name: string, part: Element): Box => {
      const {left, right, top, bottom} = part.getBoundingClientRect();
      return {name, left, right, top, bottom};
    };
    const edge = boxOf('the map', element);
    const padding = getComputedStyle(element);
    return {
      // Words lie over its padding, or it fades there.
      map: {
        ...edge,
        left: edge.left + parseFloat(padding.paddingLeft),
        bottom: edge.bottom - parseFloat(padding.paddingBottom),
      },
      names: [...element.querySelectorAll<SVGElement>('[data-part="name"]')]
        .filter(({style}) => style.opacity !== '0')
        .map((name) => boxOf(name.textContent, name)),
    };
  });

const meet = (a: Box, b: Box) =>
  a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;

/** What is wrong with the names, in words. */
const faultsOf = async (page: Page) => {
  const {map: edge, names} = await namesOn(page);
  return names.flatMap((name, index) => [
    ...names
      .slice(index + 1)
      .filter((other) => meet(name, other))
      .map((other) => `${name.name} lies on ${other.name}`),
    ...(name.left < edge.left ||
    name.right > edge.right ||
    name.top < edge.top ||
    name.bottom > edge.bottom
      ? [`${name.name} leaves the map`]
      : []),
  ]);
};

const PATHS = [
  {name: 'Mount Aragats', from: 'Lake Kari', to: 'South summit'},
  {name: 'Seven Sisters', from: 'Cuckmere Haven', to: 'Birling Gap'},
  {name: 'Hornisgrinde', from: 'Mummelsee', to: 'Seibelseckle'},
];

for (const [device, viewport] of [
  ['a phone', {width: 375, height: 812}],
  ['a laptop', {width: 1280, height: 720}],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({viewport});
    testWithAi.use({viewport});

    for (const {name, from, to} of PATHS) {
      test(`keeps the names of ${name} apart`, async ({page}) => {
        await page.goto('/', {waitUntil: 'networkidle'});
        await page.getByRole('radio', {name}).click();
        // The forecast makes the names longer.
        await expect(map(page)).toContainText(/°C.*°C/);
        await expect(map(page)).not.toHaveAttribute('data-relief');

        await expect.poll(() => faultsOf(page)).toEqual([]);
        const shown = (await namesOn(page)).names.map((box) => box.name);
        expect(shown.join()).toContain(from);
        expect(shown.join()).toContain(to);
      });
    }

    testWithAi('keeps a kit’s names apart as well', async ({page}) => {
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.goto('/', {waitUntil: 'networkidle'});
      await page.getByRole('radio', {name: 'Seven Sisters'}).click();
      await page.getByRole('button', {name: 'Plan my kit'}).click();
      await expect(map(page)).toContainText('Clarity Tube');

      await expect.poll(() => faultsOf(page)).toEqual([]);
    });
  });
}

test('tells the sea from the land', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  const sea = map(page).locator('[data-part="sea"]');
  await expect(sea).toHaveCount(0);
  await page.getByRole('radio', {name: 'Seven Sisters'}).click();

  // The path runs along the cliffs, and the sea is south of all of it.
  const inSea = await sea.evaluate((element) => {
    const area = element as SVGPathElement;
    const at = (x: number, y: number) => area.isPointInFill(new DOMPoint(x, y));
    return {channel: at(360, 520), downs: at(360, 120)};
  });
  expect(inSea).toEqual({channel: true, downs: false});
});
