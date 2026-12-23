import type {Locator} from '@playwright/test';

import {
  ask,
  assistant,
  expect,
  openPage,
  planTrip,
  test,
  testWithAi,
} from './site';

const start = {name: /one-minute tour/};

test('takes the tour only when asked, and ends it at any stop', async ({
  page,
}) => {
  const tour = page.getByRole('complementary', {name: 'Tour'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(tour).toBeHidden();

  await page.getByRole('button', start).click();
  await expect(tour).toBeFocused();
  await expect(tour).toContainText('1 of 5');
  await tour.getByRole('button', {name: 'Next'}).click();
  await page.reload();
  await expect(tour).toContainText('2 of 5');

  await tour.getByRole('link', {name: 'Open the planner'}).click();
  await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
  await tour.getByRole('button', {name: 'Next'}).click();
  await tour.getByRole('link', {name: 'Show me that kit'}).click();
  await expect(
    page.getByRole('button', {name: 'Reserve it with someone'}),
  ).toBeInViewport();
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

/**
 * The steps of an activity. What a lookup asked for counts too, but not the kit
 * that was reserved, since the weather has a say in it.
 */
const stepsOf = (activity: Locator) =>
  activity.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => {
      const [part, step, detail] = [...row.children].map(
        ({textContent}) => textContent,
      );
      return part === 'Page' ? [part, step] : [part, step, detail];
    }),
  );

testWithAi('shows the steps that a plan takes today', async ({page}) => {
  await page.goto('/under-the-hood');
  const example = await stepsOf(
    page.getByRole('region', {name: 'Example of the activity in a tab'}),
  );

  await page.goto('/');
  await planTrip(page, 'Seven Sisters');
  await page
    .getByRole('button', {name: 'Reserve this kit'})
    .click({timeout: 25_000});
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();
  await openPage(page, 'Under the hood');
  const activity = page.getByRole('region', {name: 'Activity in this tab'});
  await expect(activity).toContainText('reserve_kit');

  // When this fails, the example has to be recorded again.
  expect(example).toEqual(await stepsOf(activity));
});
