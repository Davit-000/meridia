import {ask, assistant, expect, test, testWithAi} from './site';

const start = {name: /one-minute tour/};

test('takes the tour only when asked, and ends it at any stop', async ({
  page,
}) => {
  const tour = page.getByRole('complementary', {name: 'Tour'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(tour).toBeHidden();

  await page.getByRole('button', start).click();
  await expect(tour).toBeFocused();
  await expect(tour).toContainText('1 of 4');
  await tour.getByRole('button', {name: 'Next'}).click();
  await page.reload();
  await expect(tour).toContainText('2 of 4');

  await tour.getByRole('button', {name: 'Next'}).click();
  await tour.getByRole('link', {name: 'Open the harbour'}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Rob this shop',
  );
  await tour.getByRole('button', {name: 'Next'}).click();
  await tour.getByRole('link', {name: 'Open Under the hood'}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Under the hood',
  );
  await tour.getByRole('button', {name: 'Finish'}).click();
  await expect(tour).toBeHidden();

  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', start).click();
  await tour.getByRole('button', {name: 'Skip the tour'}).click();
  await expect(tour).toBeHidden();
});

testWithAi('shows an example until something happens', async ({page}) => {
  const example = page.getByRole('region', {
    name: 'Example of the activity in a tab',
  });
  await page.goto('/under-the-hood');
  await expect(example).toContainText('Example, not yours');
  await expect(example).toContainText('reserve_kit');

  await ask(page, 'Compare instruments for a river');
  await expect(assistant(page)).toContainText('is the lightest');
  await expect(example).toBeHidden();
  await expect(
    page.getByRole('region', {name: 'Activity in this tab'}),
  ).toContainText('compare_instruments');
});
