import {expect, header, test, testWithAi} from './site';

const DESCRIPTION = 'Name a reading, or describe the job';

test('keywords work without any AI', async ({page}) => {
  await page.goto('/');
  await expect(async () => {
    await page.getByLabel(DESCRIPTION).fill('compass for the night');
    await page.getByRole('button', {name: 'Search keywords'}).click();
    await expect(page).toHaveURL(/query=/, {timeout: 500});
  }).toPass();

  const catalog = page.getByRole('region', {name: 'Catalog'});
  await expect(catalog.getByRole('heading', {level: 3}).first()).toHaveText(
    'Night Compass',
  );
});

test('offers to connect, and a demo to those who have no AI', async ({
  page,
}) => {
  const find = page.getByRole('button', {name: 'Find with my AI'});
  const offer = page.getByRole('button', {
    name: 'Try it with a scripted stand-in',
  });
  await page.goto('/');
  // The offer appears once the page looked for a wallet, so it is ready.
  await expect(offer).toBeVisible();
  await page.getByLabel(DESCRIPTION).fill('tide under $200');
  await find.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(find).toBeVisible();

  await offer.click();
  await expect(
    page.getByRole('complementary', {name: 'Scripted demo'}),
  ).toBeVisible();
  await expect(header(page)).toContainText('Your AI: Scripted demo');

  await page.getByRole('button', {name: 'Leave the demo'}).click();
  await expect(
    header(page).getByRole('button', {name: 'Connect your AI'}),
  ).toBeVisible();
});

testWithAi('turns a description into filters to take off', async ({page}) => {
  const filters = page.getByRole('group', {name: 'Active filters'});
  await page.goto('/');
  await expect(header(page)).toContainText('Your AI');
  await page.getByLabel(DESCRIPTION).fill('Wind on a ridge, under $150');
  await page.getByRole('button', {name: 'Find with my AI'}).click();

  await expect(filters).toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');

  await filters.getByRole('link', {name: 'Remove filter: Alpine'}).click();
  await expect(filters).not.toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');
});

testWithAi('plans a kit inside the budget and reserves it', async ({page}) => {
  await page.goto('/planner');
  await expect(header(page)).toContainText('Your AI');
  await page
    .getByLabel(/Where are you going/)
    .fill('Surveying tide pools on a rocky coast');
  await page.getByLabel('Budget').fill('250');
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  const plan = page.getByRole('region', {name: 'Scripted field kit'});
  await expect(plan).toBeVisible();
  const total = await plan.locator('tfoot td').last().textContent();
  expect(Number(total?.replace('$', ''))).toBeLessThanOrEqual(250);

  await plan.getByRole('button', {name: 'Reserve this kit'}).click();
  await expect(page.getByText(/Reserved as MR-/)).toBeVisible();

  await page.getByRole('link', {name: 'Under the hood'}).click();
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  await expect(activity).toContainText('reserve_kit');
  await expect(activity).toContainText('Structured answer');
});

testWithAi('says what a trip is missing', async ({page}) => {
  await page.goto('/planner');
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
  await page.goto('/planner', {waitUntil: 'networkidle'});
  await page.getByLabel(/Where are you going/).fill('Tide pools on a coast');
  await page.getByRole('button', {name: 'Plan my kit'}).click();
  const running = page.getByRole('main').getByLabel('Running');
  await expect(running.first()).toBeVisible();

  await page.getByRole('button', {name: 'Stop'}).click();
  await expect(running).toHaveCount(0);
  release();

  // A plan that starts over would ask the visitor's AI a second time.
  await page.getByRole('link', {name: 'Under the hood'}).click();
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  await expect(activity.getByText('Model step')).toHaveCount(1);
});
