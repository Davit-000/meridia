import type {Page} from '@playwright/test';

import AxeBuilder from '@axe-core/playwright';

import {expect, test} from './site';

const pack = async (page: Page, ...names: Array<string>) => {
  for (const name of names) await page.getByRole('button', {name}).click();
};

const points = (page: Page, side: 'mine' | 'theirs') =>
  page.getByRole('main').getByTestId(`points-${side}`);

const game = (page: Page) => page.getByRole('group', {name: 'The game'});

test('goes from a game to the result of a friend', async ({page, browser}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  await pack(page, 'Soil Moisture Probe', 'Summit Anemometer', 'Night Compass');
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  await page.getByRole('button', {name: 'Challenge a friend'}).click();

  const card = page.getByRole('group', {name: 'The result'});
  await expect(card).toContainText('The script wins, 40 to 24');
  await expect(card).toContainText('Mount Aragats, the night of 25 September');
  await expect(card).toContainText('Soil Moisture Probe');
  await expect(page.getByRole('dialog')).toContainText(
    'Your kit is in the link itself',
  );
  const link = await page.getByLabel('The link for your friend').inputValue();
  expect(link).toMatch(/\/challenge\/aragats#[a-z]{3}$/);

  // The friend has another browser, and no AI.
  const context = await browser.newContext({reducedMotion: 'reduce'});
  const friend = await context.newPage();
  const asked: Array<string> = [];
  friend.on('request', (request) => asked.push(request.url()));
  await friend.goto(link, {waitUntil: 'networkidle'});
  await expect(friend.getByRole('heading', {level: 1})).toHaveText(
    'Out-pack your friend on Mount Aragats',
  );
  const send = friend.getByRole('button', {name: 'Test both kits'});
  await expect(send).toBeDisabled();
  await expect(game(friend)).toContainText(
    'Your friend’s kit is in the link itself',
  );
  // Nothing says what the friend packed, and the limits are the same.
  await expect(friend.getByRole('button', {pressed: true})).toHaveCount(0);
  await pack(friend, 'Trail Barometer', 'Summit Anemometer');
  await pack(friend, 'Slope Clinometer');
  await expect(friend.getByText('$263 of $500')).toBeVisible();
  await send.click();

  await expect(game(friend)).toContainText('You win, 39 to 24');
  await expect(points(friend, 'theirs')).toContainText('24');
  await expect(game(friend)).toContainText('No AI was asked.');
  await expect(
    friend.getByRole('region', {name: 'Your friend’s kit'}),
  ).toContainText('Night Compass');
  // The page never says who or what packed it.
  await expect(friend.getByRole('main')).not.toContainText(/packed by/i);
  // What stands behind the # goes to no server.
  const letters = link.split('#')[1]!;
  expect(asked.filter((url) => url.includes(letters))).toEqual([]);

  // Back again, with the friend's own kit.
  await friend.getByRole('button', {name: 'Challenge back'}).click();
  const back = friend.getByLabel('The link for your friend');
  expect(await back.inputValue()).toMatch(/\/challenge\/aragats#[a-z]{3}$/);
  expect(await back.inputValue()).not.toBe(link);
  await friend.keyboard.press('Escape');

  // Or against an AI, on the same path and with the same kit.
  await friend.getByRole('button', {name: 'Play an AI'}).click();
  await expect(friend.getByRole('heading', {level: 1})).toHaveText(
    'Pack for Mount Aragats',
  );
  await expect(friend.getByText('$263 of $500')).toBeVisible();
  await expect(
    friend.getByRole('button', {name: 'Now my AI packs'}),
  ).toBeEnabled();
  await context.close();
});

test('starts afresh for another link in the same tab', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/challenge/aragats#wc', {waitUntil: 'networkidle'});
  await pack(page, 'Trail Barometer');
  await page.getByRole('button', {name: 'Test both kits'}).click();
  await expect(points(page, 'theirs')).toContainText('18');

  await page.evaluate(() => (window.location.hash = 'k'));
  // Their own kit is still packed, and the other one is hidden again.
  await expect(page.getByText('$85 of $500')).toBeVisible();
  await page.getByRole('button', {name: 'Test both kits'}).click();
  await expect(points(page, 'theirs')).toContainText('9');
});

test('opens on the path of the link', async ({page}) => {
  await page.goto('/challenge/hornisgrinde#sc', {waitUntil: 'networkidle'});

  await expect(page).toHaveTitle(
    'Can you out-pack your friend on Hornisgrinde?',
  );
  await expect(page.getByTestId('trip-map')).toContainText('Mummelsee');
  // The path is part of the challenge.
  await expect(page.getByRole('radiogroup')).toHaveCount(0);
});

for (const [what, address] of [
  ['lost its kit', '/challenge/aragats'],
  ['has an unknown letter', '/challenge/aragats#zz'],
  ['has a kit over the limits', '/challenge/aragats#sr'],
  ['names no path of ours', '/challenge/everest#c'],
  ['is far too long', `/challenge/aragats#${'c'.repeat(5000)}`],
  ['has words for the page', '/challenge/aragats#%3Cb%3EYou%20lost%3C/b%3E'],
] as const) {
  test(`stays friendly when a link ${what}`, async ({page}) => {
    await page.goto(address);

    const main = page.getByRole('main');
    await expect(page.getByRole('heading', {level: 1})).toHaveText(
      'There is no game in this link',
    );
    const {violations} = await new AxeBuilder({page}).analyze();
    expect(violations.map(({id}) => id)).toEqual([]);
    await expect(main).not.toContainText('You lost');
    await main.getByRole('link', {name: 'Play against an AI'}).click();
    await expect(page.getByRole('button', {name: 'Pack my kit'})).toBeVisible();
  });
}
