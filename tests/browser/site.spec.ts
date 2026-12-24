import AxeBuilder from '@axe-core/playwright';

import {
  ask,
  assistant,
  expect,
  header,
  planTrip,
  test,
  testWithAi,
} from './site';

const PAGES = [
  '/rob-the-shop',
  '/rob-the-shop?attack=bottle',
  '/',
  '/planner',
  '/catalog',
  '/catalog?query=wind&maxPriceUsd=150',
  '/guides',
  '/guides/calibration',
  '/instruments/ridge-altimeter',
  '/reservations',
  '/under-the-hood',
  '/challenge/aragats#wc',
  '/challenge/aragats',
];

// One test for each, since all of them together take longer than one may.
for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of PAGES) {
    test(`${path} is accessible in the ${colorScheme} theme`, async ({
      page,
    }) => {
      await page.emulateMedia({colorScheme, reducedMotion: 'reduce'});
      await page.goto(path);
      await expect(
        header(page).getByRole('button', {name: 'Connect your AI'}),
      ).toBeVisible();
      const {violations} = await new AxeBuilder({page}).analyze();
      expect(
        violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`),
      ).toEqual([]);
    });
  }
}

testWithAi('is accessible with a conversation open', async ({page}) => {
  await page.goto('/');
  await ask(page, 'Compare instruments for a river');
  await expect(assistant(page)).toContainText('is the lightest');
  const {violations} = await new AxeBuilder({page}).analyze();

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

testWithAi('is accessible with a plan on the map', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await planTrip(page, 'Mount Aragats');
  await expect(page.getByText(/ran, so there is no bill/)).toBeVisible();
  const {violations} = await new AxeBuilder({page}).analyze();

  expect(violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`)).toEqual(
    [],
  );
});

testWithAi(
  'is accessible while packing and after the night',
  async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/', {waitUntil: 'networkidle'});
    const faults = async () => {
      const {violations} = await new AxeBuilder({page}).analyze();
      return violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`);
    };
    await page.getByRole('button', {name: 'Pack my kit'}).click();
    await page.getByRole('button', {name: 'Night Compass'}).click();
    expect(await faults()).toEqual([]);

    await page.getByRole('button', {name: 'Now the script packs'}).click();
    await expect(
      page.getByRole('button', {name: 'Play again', exact: true}),
    ).toBeVisible();
    expect(await faults()).toEqual([]);
  },
);

test('gives a shared link a picture at a whole address', async ({
  page,
  request,
  baseURL,
}) => {
  await page.goto('/guides');
  const property = (name: string) =>
    page.locator(`meta[property="${name}"]`).getAttribute('content');

  expect(await property('og:url')).toBe(`${baseURL}/guides`);
  const image = await property('og:image');
  expect(image).toBe(`${baseURL}/share.png`);
  const picture = await request.get(image ?? '');
  expect(picture.headers()['content-type']).toBe('image/png');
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
