import {FRAGILE_KITS, SCREENS, expectClearBoxes} from './night-box';
import {assistant, expect, header, map, test, testWithAi} from './site';

// The other tests have no 3D, see `playwright.config.ts`.
test.use({launchOptions: {args: []}});
testWithAi.use({
  launchOptions: {args: []},
  viewport: {width: 400, height: 800},
});

testWithAi('raises the printed map to the real terrain', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  // The page times one picture and keeps the printed map when it is slow. It
  // waits for that picture here, so this makes any machine look quick.
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {};
  });
  await page.goto('/');
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });
  const summit = map(page).locator('[data-stop="2"]');
  const raised = await summit.getAttribute('transform');

  // Another path brings its own terrain, and its stops stand elsewhere.
  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });
  await expect(map(page).locator('[data-stop="0"]')).toContainText('Mummelsee');
  await expect(summit).not.toHaveAttribute('transform', raised ?? '');
});

testWithAi('leaves the header above it free to click', async ({page}) => {
  await page.setViewportSize({width: 1210, height: 850});
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {};
  });
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await expect(map(page)).toHaveAttribute('data-relief', 'on', {
    timeout: 20_000,
  });

  // A real click, which fails when something lies over the button.
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(assistant(page)).toBeVisible();
});

for (const [device, viewport] of SCREENS) {
  for (const path of Object.keys(FRAGILE_KITS) as Array<
    keyof typeof FRAGILE_KITS
  >) {
    test(`keeps the box of a failure clear on ${path}, on ${device}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      // Where things lie is worked out without the picture itself, which would
      // take too long without a graphics chip.
      await page.addInitScript(() => {
        WebGL2RenderingContext.prototype.readPixels = () => {};
        WebGL2RenderingContext.prototype.drawElements = () => {};
      });
      await page.goto('/', {waitUntil: 'networkidle'});
      await page.getByRole('radio', {name: path}).click();
      await expect(map(page)).toHaveAttribute('data-relief', 'on', {
        timeout: 20_000,
      });

      await expectClearBoxes(page, path);
    });
  }
}
