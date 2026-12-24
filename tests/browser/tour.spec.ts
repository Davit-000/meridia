import AxeBuilder from '@axe-core/playwright';

import type {Locator, Page} from '@playwright/test';

import {
  ask,
  assistant,
  expect,
  openPage,
  planTrip,
  test,
  testWithAi,
} from './site';

const start = {name: /tour in three steps/};
const tourOf = (page: Page) => page.getByRole('complementary', {name: 'Tour'});

const SCREENS = [
  ['a phone', {width: 390, height: 844}],
  ['a small phone', {width: 390, height: 664}],
  ['a laptop', {width: 1280, height: 720}],
] as const;

test('takes the tour only when asked, and ends it at any step', async ({
  page,
}) => {
  const tour = tourOf(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(tour).toBeHidden();

  await page.getByRole('button', start).click();
  await expect(tour).toBeFocused();
  await expect(tour).toContainText('1 of 3');
  await page.reload();
  await expect(tour).toContainText('1 of 3');
  await tour.getByRole('button', {name: 'Leave the tour'}).click();
  await expect(tour).toBeHidden();
});

for (const [name, viewport] of SCREENS) {
  testWithAi(`leads through three steps on ${name}`, async ({page}) => {
    // Three pages, a passkey and a plan, one after the other.
    testWithAi.slow();
    await page.setViewportSize(viewport);
    const tour = tourOf(page);
    const panel = assistant(page);
    /** All of it is on the screen, and it hides nothing of the step. */
    const expectClear = async (button: Locator) => {
      await expect(button).toBeInViewport({ratio: 1});
      for (const own of await tour.locator('a, button').all()) {
        await expect(own).toBeInViewport({ratio: 1});
        const [inner, outer] = [
          (await own.boundingBox())!,
          (await tour.boundingBox())!,
        ];
        expect(inner.x).toBeGreaterThanOrEqual(outer.x);
        expect(inner.x + inner.width).toBeLessThanOrEqual(
          outer.x + outer.width,
        );
      }
      const notice = page.getByRole('complementary', {name: 'Scripted demo'});
      const [strip, target, below] = [
        (await tour.boundingBox())!,
        (await button.boundingBox())!,
        (await notice.boundingBox())!,
      ];
      expect(target.y).toBeGreaterThanOrEqual(strip.y + strip.height);
      expect(target.y + target.height).toBeLessThanOrEqual(below.y);
    };
    await page.goto('/', {waitUntil: 'networkidle'});
    await page.getByRole('button', start).click();

    await tour.getByRole('button', {name: 'Ask the assistant'}).click();
    await expect(panel.getByRole('textbox')).toHaveValue(
      'Reserve the Night Compass',
    );
    await panel.getByRole('button', {name: 'Send'}).click();
    await panel.getByRole('button', {name: 'Confirm with a passkey'}).click();
    await expect(
      panel.getByRole('region', {name: /^Reservation MR-/}),
    ).toBeVisible();
    await panel.getByRole('button', {name: 'Close'}).click();

    const {violations} = await new AxeBuilder({page})
      .include('[aria-label=Tour]')
      .analyze();
    expect(violations.map(({id}) => id)).toEqual([]);
    await tour.getByRole('link', {name: 'Next'}).click();
    await expect(tour).toContainText('2 of 3');
    await expect(page).toHaveURL('/rob-the-shop?attack=swapped');
    const swap = page.getByRole('button', {
      name: 'Swap the cargo',
      exact: true,
    });
    await expectClear(swap);
    await swap.click();
    await page.getByRole('button', {name: 'Skip', exact: true}).click();
    await expect(
      page.getByText('Stopped by AI Connect.', {exact: true}),
    ).toBeVisible({
      timeout: 30_000,
    });

    await tour.getByRole('link', {name: 'Next'}).click();
    await expect(tour).toContainText('3 of 3');
    const plan = page.getByRole('button', {name: 'Plan my kit'});
    await expectClear(plan);
    await plan.click();
    await page.getByRole('button', {name: 'Show the kit now'}).click();
    await expect(
      page.getByRole('button', {name: 'Reserve this kit'}),
    ).toBeVisible();
    await tour.getByRole('button', {name: 'Finish'}).click();
    await expect(tour).toBeHidden();
  });
}

test('leads back to a step from another page', async ({page}) => {
  const tour = tourOf(page);
  await page.goto('/for-tensorpass', {waitUntil: 'networkidle'});
  await page
    .getByRole('main')
    .getByRole('link', {name: 'Attack the approvals'})
    .click();
  await expect(tour).toContainText('2 of 3');
  await expect(tour.getByRole('link', {name: 'Open Rob us'})).toHaveCount(0);

  await openPage(page, 'Shop');
  await tour.getByRole('link', {name: 'Open Rob us'}).click();
  await expect(page).toHaveURL('/rob-the-shop?attack=swapped');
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
