import AxeBuilder from '@axe-core/playwright';

import {ask, assistant, expect, header, test, testWithAi} from './site';

const PAGES = [
  '/',
  '/planner',
  '/guides',
  '/guides/calibration',
  '/instruments/ridge-altimeter',
  '/reservations',
  '/under-the-hood',
];

for (const colorScheme of ['light', 'dark'] as const) {
  test(`is accessible in the ${colorScheme} theme`, async ({page}) => {
    await page.emulateMedia({colorScheme, reducedMotion: 'reduce'});
    for (const path of PAGES) {
      await page.goto(path);
      await expect(
        header(page).getByRole('button', {name: 'Connect your AI'}),
      ).toBeVisible();
      const {violations} = await new AxeBuilder({page}).analyze();
      const found = violations.map(
        ({id, nodes}) => `${path} ${id}: ${nodes[0]?.html}`,
      );
      expect(found).toEqual([]);
    }
  });
}

testWithAi('is accessible with a conversation open', async ({page}) => {
  await page.goto('/');
  await ask(page, 'Compare instruments for a river');
  await expect(assistant(page)).toContainText('is the lightest');
  const {violations} = await new AxeBuilder({page})
    // AI Connect 0.1.26 puts a <header> in the panel's dialog, which counts as
    // a second banner.
    .disableRules(['landmark-no-duplicate-banner', 'landmark-unique'])
    .analyze();

  expect(violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`)).toEqual(
    [],
  );
});

test('fits a phone', async ({page}) => {
  await page.setViewportSize({width: 360, height: 740});
  for (const path of PAGES) {
    await page.goto(path);
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width, path).toBeLessThanOrEqual(360);
  }
});

test('answers an unknown address with its own page', async ({page}) => {
  for (const path of ['/telescopes', '/instruments/telescope']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByText('This page is not on the chart')).toBeVisible();
  }
});

test('publishes where its tools are', async ({page, request, baseURL}) => {
  await page.goto('/');
  const href = await page.locator('link[rel="mcp"]').getAttribute('href');
  const card = await request.get(href ?? '');
  expect(await card.json()).toMatchObject({
    remotes: [{url: `${baseURL}/api/mcp`}],
  });

  const catalog = await request.get('/.well-known/ai-catalog.json');
  expect(catalog.headers()['content-type']).toContain(
    'application/ai-catalog+json',
  );
});
