import {expect, mark, planExample, testWithAi} from './site';

// The other tests have no 3D, see `playwright.config.ts`.
testWithAi.use({
  launchOptions: {args: []},
  viewport: {width: 400, height: 800},
});

testWithAi(
  'raises the chart to an island that says the same',
  async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    // The page times one picture and keeps the printed chart when it is slow. It
    // waits for that picture here, so this makes any machine look quick.
    await page.addInitScript(() => {
      WebGL2RenderingContext.prototype.readPixels = () => {};
    });
    await page.goto('/');
    const chart = page.locator('nav[data-relief="on"]');
    await expect(chart).toBeVisible({timeout: 20_000});
    const summit = mark(page, 'Summit Anemometer');
    // On paper it stands at 460, 178. On the mountain it is somewhere else.
    await expect(summit.locator('g')).not.toHaveAttribute(
      'transform',
      'translate(460 178)',
    );

    await planExample(page, 'Tide pools');
    await expect(mark(page, 'Tide Gauge Mini, in the kit')).toBeVisible({
      timeout: 20_000,
    });
    await expect(chart.locator('[data-leg]').last()).toHaveAttribute(
      'd',
      /^M.*(L.*){24}$/,
      {timeout: 20_000},
    );
    await mark(page, 'Clarity Tube, in the kit').click();
    await expect(page.getByRole('heading', {level: 1})).toHaveText(
      'Clarity Tube',
    );
  },
);
