import type {Page} from '@playwright/test';

import {expect, header, openPage, planner, test, testWithAi} from './site';
import {connectStandIn, letItAnswer} from './stand-in-ai';

// The game and the planner each have a map of their own, for the same paths.

const chosen = (page: Page) => page.getByRole('radio', {checked: true});

test('keep the path from one page to the other', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: 'Seven Sisters'}).click();
  await openPage(page, 'Plan a kit');
  await expect(chosen(page)).toHaveText('Seven Sisters');
  await expect(planner(page)).toContainText('We survey the rock pools');

  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await openPage(page, 'Play');
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Out-pack your AI on Hornisgrinde',
  );
  await page.reload();
  await expect(chosen(page)).toHaveText('Hornisgrinde');
});

testWithAi(
  'bring a plan back that was made for another path',
  async ({page}) => {
    // Holds the plan back until the visitor has gone on.
    let release = () => {};
    const gone = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/mcp', async (route) => {
      if (route.request().postData()?.includes('tools/call')) await gone;
      await route.continue().catch(() => {});
    });
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/planner');
    await expect(header(page)).toContainText('Your AI');
    await page.getByRole('button', {name: 'Plan my kit'}).click();
    await expect(page.getByRole('button', {name: 'Stop'})).toBeVisible();

    await openPage(page, 'Play');
    await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
    release();
    await page.getByRole('button', {name: 'View'}).click();

    await expect(page).toHaveURL('/planner');
    await expect(chosen(page)).toHaveText('Mount Aragats');
    await expect(page.getByTestId('kit-total')).toContainText('$263 of $500');
  },
);

test('bring a game back that was played for another path', async ({page}) => {
  await connectStandIn(page, {kits: [['night-compass']], waits: true});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  await page.getByRole('button', {name: 'Slope Clinometer'}).click();
  await page.getByRole('button', {name: 'Now my Stand-in AI packs'}).click();
  await expect(page.getByText('Your Stand-in AI is packing.')).toBeVisible();

  await openPage(page, 'Plan a kit');
  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  // Who comes back while it packs sees what it packs for.
  await openPage(page, 'Play');
  await expect(chosen(page)).toHaveText('Mount Aragats');
  await openPage(page, 'Plan a kit');
  await page.getByRole('radio', {name: 'Seven Sisters'}).click();
  await letItAnswer(page);
  await page.getByRole('button', {name: 'View'}).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', {level: 1})).toContainText(
    'The night of',
  );
  await expect(page.getByRole('button', {name: 'Play again'})).toBeVisible();
});
