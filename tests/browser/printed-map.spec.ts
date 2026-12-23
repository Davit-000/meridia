import {faultsOf, namesOn} from './map-names';
import {expectClearBoxes} from './night-box';
import {expect, map, openPlanner, test, testWithAi} from './site';

// These tests run without 3D, so what they see is the printed map.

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

    for (const path of [
      'Mount Aragats',
      'Seven Sisters',
      'Hornisgrinde',
    ] as const) {
      test(`keeps the box of a failure clear on ${path}`, async ({page}) => {
        await page.goto('/', {waitUntil: 'networkidle'});

        await expectClearBoxes(page, path);
      });
    }

    testWithAi('keeps a kit’s names apart as well', async ({page}) => {
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.goto('/', {waitUntil: 'networkidle'});
      await page.getByRole('radio', {name: 'Seven Sisters'}).click();
      await openPlanner(page);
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
