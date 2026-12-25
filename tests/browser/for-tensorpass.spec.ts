import AxeBuilder from '@axe-core/playwright';

import type {Page} from '@playwright/test';

import {expect, header, test} from './site';

const QUICKSTART = 'https://tensorpass.app/docs/quickstart/react';
const footer = (page: Page) => page.getByRole('contentinfo');
const main = (page: Page) => page.getByRole('main');

test('the footer leads to the quickstart and to the page for the team', async ({
  page,
}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(
    footer(page).getByRole('link', {name: 'Add this to your site'}),
  ).toHaveAttribute('href', QUICKSTART);

  await footer(page)
    .getByRole('link', {name: 'For the TensorPass team'})
    .click();
  await expect(page).toHaveURL('/for-tensorpass');
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'For the TensorPass team',
  );
  await expect(page).toHaveTitle('For the TensorPass team | Meridian');
  await expect(
    header(page).getByRole('link', {name: 'For the TensorPass team'}),
  ).toHaveCount(0);
});

test('each step of the path leads to what it describes', async ({page}) => {
  const steps = [
    [
      'Ask the assistant to reserve something',
      '/instruments/night-compass',
      'Send',
    ],
    ['Attack the approvals', '/rob-the-shop?attack=swapped', 'Swap the cargo'],
    ['Let your AI plan a kit', '/planner', 'Plan my kit'],
  ] as const;
  const more = [
    ['Fool your own AI', '/rob-the-shop?attack=bottle', 'Message in a bottle'],
    [
      'Reserve with a second person',
      '/reservations#for-two',
      'Reserve it with someone',
    ],
    ['Play the game', '/', 'Pack my kit'],
    ['Look under the hood', '/under-the-hood', undefined],
  ] as const;
  await page.goto('/for-tensorpass', {waitUntil: 'networkidle'});
  await expect(
    main(page).getByRole('list').first().getByRole('listitem'),
  ).toHaveCount(steps.length);

  for (const [name, address, button] of [...steps, ...more]) {
    await main(page).getByRole('link', {name}).click();
    await expect(page).toHaveURL(address);
    if (button) {
      await expect(
        page.getByRole('button', {name: button, exact: true}),
      ).toBeVisible();
    }
    await page.goBack();
    await expect(page).toHaveURL('/for-tensorpass');
  }
});

test('names the findings at the top, and leads to them', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/for-tensorpass', {waitUntil: 'networkidle'});
  await expect(page.getByText('What I’d improve in it:')).toBeInViewport();
  await page.getByRole('link', {name: 'The details and the tests'}).click();
  await expect(
    page.getByRole('heading', {name: 'What could be better in AI Connect'}),
  ).toBeInViewport();
  await expect(page.getByRole('link', {name: 'issue 1418'})).toHaveAttribute(
    'href',
    'https://github.com/tensorpass/aiconnect/issues/1418',
  );
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`is accessible and fits a phone in the ${colorScheme} theme`, async ({
    page,
  }) => {
    await page.setViewportSize({width: 360, height: 740});
    await page.emulateMedia({colorScheme, reducedMotion: 'reduce'});
    await page.goto('/for-tensorpass', {waitUntil: 'networkidle'});
    const {violations} = await new AxeBuilder({page}).analyze();
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );

    expect(violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`)).toEqual(
      [],
    );
    expect(width).toBeLessThanOrEqual(360);
  });
}

test('shows code for a site of one’s own, and the way to the quickstart', async ({
  page,
}) => {
  await page.goto('/for-tensorpass');

  await expect(
    page.getByRole('region', {name: 'A chat on your own site', exact: true}),
  ).toContainText("new McpToolSource('/api/mcp', 'Your shop')");
  await expect(
    main(page).getByRole('link', {name: 'React quickstart'}),
  ).toHaveAttribute('href', QUICKSTART);
});

test('asks search engines to leave it out, and still shares well', async ({
  request,
}) => {
  const response = await request.get('/for-tensorpass', {
    headers: {accept: 'text/html'},
  });
  const html = await response.text();

  expect(response.headers()['x-robots-tag']).toBe('noindex');
  expect(html).toContain('<meta name="robots" content="noindex"');
  expect(html).toContain(
    '<meta property="og:title" content="For the TensorPass team"',
  );
});
