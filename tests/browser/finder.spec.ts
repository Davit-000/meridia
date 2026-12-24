import {expect, header, openPage, test, testWithAi} from './site';
import {
  connectTalker,
  letItAnswer,
  requestsToAi,
  signInWithoutPlan,
} from './stand-in-ai';

const DESCRIPTION = 'Name a reading, or describe the job';

test('keywords work without any AI', async ({page}) => {
  await page.goto('/catalog');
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
  const find = page.getByRole('button', {name: 'Find with AI'});
  const offer = page.getByRole('button', {
    name: 'Try it with a scripted stand-in',
  });
  await page.goto('/planner', {waitUntil: 'networkidle'});
  // The offer appears once the page looked for a wallet, so it is ready.
  await expect(offer).toBeVisible();
  await openPage(page, 'Shop');
  await page.getByLabel(DESCRIPTION).fill('tide under $200');
  await find.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(find).toBeVisible();

  await openPage(page, 'Plan a kit');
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

testWithAi('finds something for its own example', async ({page}) => {
  await page.goto('/catalog');
  await expect(header(page)).toContainText('Your AI');
  const field = page.getByLabel(DESCRIPTION);
  await field.fill((await field.getAttribute('placeholder')) ?? '');
  await page.getByRole('button', {name: 'Find with AI'}).click();
  await expect(
    page
      .getByRole('region', {name: 'Catalog'})
      .getByRole('heading', {level: 3, name: 'Summit Anemometer'}),
  ).toBeVisible();
});

testWithAi('turns a description into filters to take off', async ({page}) => {
  const filters = page.getByRole('group', {name: 'Active filters'});
  await page.goto('/catalog');
  await expect(header(page)).toContainText('Your AI');
  await page.getByLabel(DESCRIPTION).fill('Wind on a ridge, under $150');
  await page.getByRole('button', {name: 'Find with AI'}).click();

  await expect(filters).toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');

  await filters.getByRole('link', {name: 'Remove filter: Alpine'}).click();
  await expect(filters).not.toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');
});

for (const [what, path] of [
  ['a newer search', '/catalog'],
  ['the same search again', '/catalog?query=compass'],
] as const) {
  test(`${what} stops the AI, whose answer comes too late`, async ({page}) => {
    const filters = {query: 'wind', maxPriceUsd: 150};
    await connectTalker(page, [{content: JSON.stringify(filters)}], {
      waits: true,
    });
    await page.goto(path, {waitUntil: 'networkidle'});
    const field = page.getByLabel(DESCRIPTION);
    const find = page.getByRole('button', {name: 'Find with AI'});
    await field.fill('Wind on a ridge, under $150');
    await find.click();
    await expect(page.getByRole('button', {name: 'Stop'})).toBeVisible();

    await field.fill('compass');
    await page.getByRole('button', {name: 'Search keywords'}).click();
    await expect(page).toHaveURL('/catalog?query=compass');
    await expect(find).toBeVisible();

    await letItAnswer(page);
    await expect.poll(() => requestsToAi(page)).toBe(1);
    // An answer that counts takes less than this to show.
    await page.waitForTimeout(500);
    await expect(page).toHaveURL('/catalog?query=compass');
    await expect(field).toHaveValue('compass');
  });
}

test('a search by keywords takes the failure of the AI away', async ({
  page,
}) => {
  await page.goto('/catalog', {waitUntil: 'networkidle'});
  await signInWithoutPlan(page, {
    code: 'free_week_used',
    status: 429,
    subscription: 'none',
  });
  await page.getByLabel(DESCRIPTION).fill('Wind on a ridge');
  await page.getByRole('button', {name: 'Find with AI'}).click();
  const main = page.getByRole('main');
  const failure = main.getByText('free answers');
  const offer = main.getByRole('region', {name: 'Your TensorPass plan'});
  await expect(failure).toBeVisible();
  await expect(offer).toBeVisible();

  await page.getByLabel(DESCRIPTION).fill('compass');
  await page.getByRole('button', {name: 'Search keywords'}).click();
  await expect(page).toHaveURL('/catalog?query=compass');
  await expect(failure).toHaveCount(0);
  await expect(offer).toHaveCount(0);
});
