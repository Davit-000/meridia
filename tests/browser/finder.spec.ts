import {expect, header, openPlanner, test, testWithAi} from './site';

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
  const find = page.getByRole('button', {name: 'Find with AI'});
  const offer = page.getByRole('button', {
    name: 'Try it with a scripted stand-in',
  });
  await page.goto('/', {waitUntil: 'networkidle'});
  await openPlanner(page);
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
  await page.getByRole('button', {name: 'Find with AI'}).click();

  await expect(filters).toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');

  await filters.getByRole('link', {name: 'Remove filter: Alpine'}).click();
  await expect(filters).not.toContainText('Alpine');
  await expect(filters).toContainText('Up to $150');
});
