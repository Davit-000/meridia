import type {Page} from '@playwright/test';

import {
  expect,
  map,
  openPage,
  openPlanner,
  openTrip,
  planTrip,
  planner,
  test,
  testWithAi,
} from './site';

const total = (page: Page) => page.getByTestId('kit-total');
const checked = (page: Page) => page.getByText('The shop checked it:');

testWithAi('plans a kit for a real path and reserves it', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('row', {name: /South summit/})).toContainText(
    '3879 m',
  );
  await planTrip(page, 'Mount Aragats');
  // The map takes some seconds to show what the lookups returned.
  await expect(checked(page)).toBeVisible({timeout: 25_000});

  await expect(total(page)).toHaveText('$263 of $500181 g');
  await expect(page.getByText('4 requests to the script')).toContainText(
    'No model ran',
  );
  const plan = page.getByRole('region', {name: 'Scripted field kit'});
  await expect(plan).toContainText(
    'It reads up to 60 m/s. South summit gets gusts of 12 m/s.',
  );
  await expect(plan.locator('tfoot td').last()).toHaveText('$263');
  // Each instrument is named where it is used.
  await expect(map(page).locator('[data-stop="2"]')).toContainText(
    'Summit Anemometer',
  );
  await expect(map(page).locator('[data-stop="1"]')).toContainText(
    'Slope Clinometer',
  );

  await page.getByRole('button', {name: 'Reserve this kit'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();

  await openPage(page, 'Under the hood');
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  for (const step of ['get_trip_conditions', 'Passkey', 'reserve_kit']) {
    await expect(activity).toContainText(step);
  }
});

testWithAi('keeps back what the cold rules out', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await planTrip(page, 'Mount Aragats');
  await expect(checked(page)).toBeVisible();

  await expect(page.getByRole('main')).toContainText(
    'Pace Rangefinder. The shop: It works from -10 °C. South summit gets down to -11 °C.',
  );
});

testWithAi('works out for itself what a limit keeps out', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: 'Seven Sisters'}).click();
  await openPlanner(page);
  await openTrip(page);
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

testWithAi('checks a coast against its tide', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await planTrip(page, 'Seven Sisters');

  await expect(total(page)).toHaveText('$275 of $300328 g');
  await expect(page.getByRole('main')).toContainText(
    'It reads up to 12 m. The tide at Birling Gap moves by 6.4 m.',
  );
});

testWithAi('goes on while the visitor looks around', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await planTrip(page, 'Mount Aragats');
  await page.getByRole('link', {name: 'Guides', exact: true}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Guides');

  await page.getByRole('button', {name: 'View'}).click();
  await expect(page).toHaveURL('/planner');
  await expect(total(page)).toContainText('$263 of $500');
});

test('walks the path with the keyboard', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  const walk = page.getByRole('slider', {name: 'Walk the path'});
  await expect(walk).toHaveAttribute('aria-valuetext', /^0.0 km, about 3192 m/);

  await walk.press('End');
  await expect(walk).toHaveAttribute(
    'aria-valuetext',
    /^4.1 km, about 38\d\d m/,
  );
});

test('says so when there is no forecast', async ({page}) => {
  await page.route('https://*.open-meteo.com/**', (route) =>
    route.fulfill({json: {}}),
  );
  await page.goto('/');

  await expect(page.getByText('The forecast could not be read.')).toBeVisible();
  await expect(page.getByRole('row', {name: /South summit/})).toContainText(
    '3879 m',
  );
});

testWithAi('says what a trip is missing', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await openPlanner(page);
  await openTrip(page);
  await page.getByLabel(/find out there/).fill('');
  await page.getByRole('button', {name: 'Change the trip'}).click();
  await expect(page.getByLabel(/find out there/)).toBeHidden();
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  // The fields open by themselves, since one of them needs the visitor.
  await expect(page.getByText('Say what you need to find out')).toBeVisible();
  await page.getByLabel(/find out there/).fill('We need the wind.');
  await page.getByRole('button', {name: 'Plan my kit'}).click();
  await expect(page.getByText('is planning your kit')).toBeVisible();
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
  await planTrip(page, 'Seven Sisters');
  const running = page.getByRole('main').getByLabel('Running');
  await expect(running.first()).toBeVisible();

  await page.getByRole('button', {name: 'Stop'}).click();
  await expect(running).toHaveCount(0);
  await expect(page.getByText('You stopped the plan.')).toBeVisible();
  // Nobody knows what the rest of it took.
  await expect(page.getByRole('region', {name: /bill/i})).toHaveCount(0);
  await expect(planner(page)).toContainText('We survey the rock pools');
  release();

  // A plan that starts over would ask the visitor's AI a second time.
  await openPage(page, 'Under the hood');
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  await expect(activity.getByText('Model step')).toHaveCount(1);
});

testWithAi.describe('on a phone, without motion', () => {
  testWithAi.use({
    viewport: {width: 390, height: 844},
    contextOptions: {reducedMotion: 'reduce'},
  });

  testWithAi('shows the plan on the map', async ({page}) => {
    await page.goto('/');
    await planTrip(page, 'Mount Aragats');

    await expect(total(page)).toHaveText('$263 of $500181 g');
    await expect(map(page)).toBeInViewport();
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(width).toBeLessThanOrEqual(390);
  });
});

test('is open from the start at its own address', async ({page}) => {
  await page.goto('/planner', {waitUntil: 'networkidle'});

  await expect(page).toHaveURL('/planner');
  await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
});
