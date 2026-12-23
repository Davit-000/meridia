import type {Page} from '@playwright/test';

import {
  expect,
  header,
  mark,
  planExample,
  planner,
  test,
  testWithAi,
} from './site';

const total = (page: Page) => page.getByTestId('kit-total');

testWithAi('plans a kit on the chart and reserves it', async ({page}) => {
  await page.goto('/');
  await planExample(page, 'Tide pools');
  // The chart takes a few seconds to play what the lookups returned.
  await expect(page.getByText('The shop checked it:')).toBeVisible({
    timeout: 15_000,
  });

  for (const name of [
    'Tide Gauge Mini',
    'Stream Thermometer',
    'Clarity Tube',
  ]) {
    await expect(mark(page, `${name}, in the kit`)).toBeVisible();
  }
  await expect(
    mark(page, 'Summit Anemometer, looked at and left out'),
  ).toBeVisible();
  // No lookup returned it, so the page says nothing of it.
  await expect(mark(page, 'Night Compass')).toBeVisible();
  await expect(total(page)).toHaveText('$275 of $300328 g');
  await expect(
    page.getByText('4 requests to the script', {exact: false}),
  ).toContainText('No model ran');

  const plan = page.getByRole('region', {name: 'Scripted field kit'});
  await expect(plan.locator('tfoot td').last()).toHaveText('$275');
  await expect(page.getByRole('main')).toContainText(
    'Summit Anemometer. The script: The rules stop at the first three that fit.',
  );

  await page.getByRole('button', {name: 'Reserve this kit'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();

  await page.getByRole('link', {name: 'Under the hood'}).click();
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  for (const step of ['Passkey', 'reserve_kit', 'Structured answer']) {
    await expect(activity).toContainText(step);
  }
});

testWithAi('works out for itself what a limit keeps out', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await expect(header(page)).toContainText('Your AI');
  await page.getByLabel(/Where are you going/).fill('Tide pools on a coast');
  await page.getByLabel('Budget').fill('20');
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  await expect(
    page.getByText('No kit suits this trip', {exact: true}),
  ).toBeVisible();
  await expect(page.getByRole('main')).toContainText(
    'Clarity Tube. The shop: With it the kit would cost $40, over your $20.',
  );
  await expect(
    page.getByRole('button', {name: 'Reserve this kit'}),
  ).toBeHidden();

  await page.getByRole('button', {name: 'Change the trip'}).click();
  await expect(page.getByLabel('Budget')).toHaveValue('20');
  await expect(planner(page)).toBeFocused();
});

testWithAi('goes on while the visitor looks around', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await planExample(page, 'Windy ridge');
  await page.getByRole('link', {name: 'Guides', exact: true}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Guides');

  await page.getByRole('button', {name: 'View'}).click();
  await expect(mark(page, 'Ridge Altimeter, in the kit')).toBeVisible();
  await expect(total(page)).toContainText('218 g of 250 g');
});

testWithAi('says what a trip is missing', async ({page}) => {
  await page.goto('/');
  await expect(header(page)).toContainText('Your AI');
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  await expect(page.getByText('Say where you are going')).toBeVisible();
});

testWithAi('ends the lookup of a plan that is stopped', async ({page}) => {
  // Holds the first lookup back until the plan is stopped.
  let release = () => {};
  const stopped = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/mcp', async (route) => {
    if (route.request().postData()?.includes('tools/call')) await stopped;
    await route.continue().catch(() => {});
  });
  await page.goto('/', {waitUntil: 'networkidle'});
  await planExample(page, 'Tide pools');
  const running = page.getByRole('main').getByLabel('Running');
  await expect(running.first()).toBeVisible();

  await page.getByRole('button', {name: 'Stop'}).click();
  await expect(running).toHaveCount(0);
  await expect(page.getByText('You stopped the plan.')).toBeVisible();
  await expect(page.getByLabel(/Where are you going/)).toHaveValue(
    /tide pools/,
  );
  release();

  // A plan that starts over would ask the visitor's AI a second time.
  await page.getByRole('link', {name: 'Under the hood'}).click();
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  await expect(activity.getByText('Model step')).toHaveCount(1);
});

testWithAi.describe('on a phone, without motion', () => {
  testWithAi.use({
    viewport: {width: 390, height: 844},
    contextOptions: {reducedMotion: 'reduce'},
  });

  testWithAi('shows the plan on the chart', async ({page}) => {
    await page.goto('/');
    await planExample(page, 'Tide pools');

    const chosen = mark(page, 'Tide Gauge Mini, in the kit');
    await expect(chosen).toBeInViewport();
    await expect(total(page)).toHaveText('$275 of $300328 g');
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width).toBeLessThanOrEqual(390);
  });
});

test('leads an old link to the planner home', async ({page}) => {
  await page.goto('/planner');

  await expect(page).toHaveURL('/');
  await expect(page.getByLabel(/Where are you going/)).toBeVisible();
});
