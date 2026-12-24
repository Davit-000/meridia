import type {Locator, Page} from '@playwright/test';

import {
  ask,
  assistant,
  expect,
  map,
  openPlanner,
  openTrip,
  test,
  testWithAi,
} from './site';
import {offerFreeAnswers} from './stand-in-ai';

const plan = (page: Page) => page.getByRole('button', {name: 'Plan my kit'});
const play = (page: Page) => page.getByRole('button', {name: 'Pack my kit'});
const paths = (page: Page) =>
  page.getByRole('radiogroup', {name: 'Choose a real path'});
const title = (page: Page) => page.getByRole('heading', {level: 1});
const light = (page: Page) => page.getByRole('slider', {name: 'Walk the path'});

/** Everything a visitor needs to start, without scrolling. */
const expectFirstScreen = async (page: Page) => {
  for (const part of [title(page), paths(page), map(page), play(page)]) {
    await expect(part).toBeInViewport({ratio: 1});
  }
};

/** The notice of the script lies over the lower edge of the window. */
const expectAboveNotice = async (page: Page, button: Locator) => {
  await expect(button).toBeInViewport({ratio: 1});
  const notice = page.getByRole('complementary', {name: 'Scripted demo'});
  const [above, over] = [
    (await button.boundingBox())!,
    (await notice.boundingBox())!,
  ];
  expect(above.y + above.height).toBeLessThanOrEqual(over.y);
};

/** Where the map is on the page, which must not change during a plan. */
const placeOfMap = async (page: Page) => map(page).boundingBox();

for (const [name, viewport] of [
  ['a phone', {width: 375, height: 812}],
  ['a tablet', {width: 768, height: 1024}],
  ['a laptop', {width: 1280, height: 720}],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({viewport});
    testWithAi.use({viewport});

    test('opens on the map, its paths and one button', async ({page}) => {
      await page.goto('/');

      await expectFirstScreen(page);
      await expect(page.getByLabel(/find out there/)).toHaveCount(0);
    });

    test('says whose AI it is and who pays, at once', async ({page}) => {
      await page.goto('/', {waitUntil: 'networkidle'});
      const line = page.getByText(
        'your AI is your own ChatGPT, Claude or Gemini through AI Connect: this shop pays $0 and holds no AI key.',
      );
      await expect(line).toBeInViewport({ratio: 1});
      const promise = page.getByText('No AI can reserve without you.');
      await expect(promise).toBeInViewport({ratio: 1});
      await offerFreeAnswers(page, {left: null, kit: ['night-compass']});
      await expect(page.getByText('3 free answers, no sign-up')).toBeInViewport(
        {ratio: 1},
      );
      await expectFirstScreen(page);

      await openPlanner(page);
      await expect(
        page.getByText('Meridian pays $0 and holds no AI key.'),
      ).toBeInViewport({ratio: 1});
      await expect(plan(page)).toBeInViewport({ratio: 1});
    });

    testWithAi('keeps the map in place from press to kit', async ({page}) => {
      await page.goto('/', {waitUntil: 'networkidle'});
      const before = await placeOfMap(page);
      await openPlanner(page);
      await plan(page).click();
      const skip = page.getByRole('button', {name: 'Show the kit now'});
      await expect(skip).toBeVisible();
      expect(await placeOfMap(page)).toEqual(before);

      await skip.click();
      const reserve = page.getByRole('button', {name: 'Reserve this kit'});
      await expect(reserve).toBeInViewport({ratio: 1});
      await expect(page.getByTestId('kit-total')).toBeInViewport({ratio: 1});
      expect(await placeOfMap(page)).toEqual(before);
    });
  });
}

// What Safari's own bars leave of an iPhone's screen.
testWithAi.describe('in Safari on a phone', () => {
  testWithAi.use({viewport: {width: 390, height: 664}});

  testWithAi('keeps the button clear of the notice', async ({page}) => {
    await page.goto('/', {waitUntil: 'networkidle'});
    await expectAboveNotice(page, play(page));
    await openPlanner(page);
    await expect(plan(page)).toBeInViewport({ratio: 1});
    await plan(page).click();
    await page.getByRole('button', {name: 'Show the kit now'}).click();

    const reserve = page.getByRole('button', {name: 'Reserve this kit'});
    await expectAboveNotice(page, reserve);
  });
});

testWithAi.describe('on a phone with the tour', () => {
  testWithAi.use({viewport: {width: 375, height: 812}});

  testWithAi('still has room for the button of the game', async ({page}) => {
    await page.goto('/', {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: /Take the tour/}).click();
    const tour = page.getByRole('complementary', {name: 'Tour'});
    await expect(tour).toContainText('1 of 3');

    await expect(page.getByText('No AI can reserve')).toBeInViewport({
      ratio: 1,
    });
    await expectAboveNotice(page, play(page));
  });
});

testWithAi('stays the first screen beside the assistant', async ({page}) => {
  await page.goto('/');
  await ask(page, 'Which compass works at night?');
  await expect(assistant(page)).toContainText('Night Compass');

  await expectFirstScreen(page);
});

test('changes the whole scene with the path', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: 'Seven Sisters'}).click();

  await expect(title(page)).toHaveText('Out-pack your AI on the Seven Sisters');
  await expect(map(page)).toContainText('Birling Gap');
  await expect(page.getByRole('row', {name: /Birling Gap/})).toBeVisible();
  await openPlanner(page);
  await expect(title(page)).toHaveText(
    'Watch an AI pack for the Seven Sisters',
  );
  await expect(page.getByRole('main')).toContainText(
    '2 days, up to $300. We survey the rock pools',
  );
});

test('keeps what was typed for a path', async ({page}) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await openPlanner(page);
  await openTrip(page);
  await page.getByLabel(/find out there/).fill('We measure the wind.');
  await page.getByLabel('Length').fill('5');
  await page.getByRole('button', {name: 'Change the trip'}).click();
  const line = page.getByText('5 days, up to $500. We measure the wind.');
  await expect(line).toBeVisible();

  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await expect(line).toBeHidden();
  await page.getByRole('radio', {name: 'Mount Aragats'}).click();
  await expect(line).toBeVisible();

  await page.reload();
  await expect(line).toBeVisible();
  await openTrip(page);
  await expect(page.getByLabel('Length')).toHaveValue('5');
});

test('walks by itself until it is stopped', async ({page}) => {
  await page.clock.install();
  await page.goto('/', {waitUntil: 'networkidle'});
  await expect(light(page)).toHaveAttribute('aria-valuenow', '0');
  await page.clock.runFor(8000);
  await expect(light(page)).not.toHaveAttribute('aria-valuenow', '0');

  // Halfway to a stop, it stays there and does not hurry on.
  const goesTo = Number(await light(page).getAttribute('aria-valuenow'));
  await page.getByRole('button', {name: 'Stop the walk'}).click();
  const stoppedAt = (await light(page).getAttribute('aria-valuenow')) ?? '';
  expect(Number(stoppedAt)).toBeLessThan(goesTo);
  await page.clock.runFor(30_000);
  await expect(light(page)).toHaveAttribute('aria-valuenow', stoppedAt);
  // Nobody asked for news of the walk.
  await expect(
    page.getByRole('group', {name: 'The game'}).getByRole('status'),
  ).toHaveCount(0);
});

test('lets the walk rest after two rounds, until it is sent off again', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/', {waitUntil: 'networkidle'});
  const again = page.getByRole('button', {name: 'Walk the path by itself'});
  /** In steps, since the page has to draw between two parts of the walk. */
  const walkFor = async (seconds: number) => {
    let walked = 0;
    while (walked < seconds && !(await again.isVisible())) {
      await page.clock.runFor(1000);
      walked += 1;
    }
    return walked;
  };
  expect(await walkFor(45)).toBe(45);
  expect(await walkFor(60)).toBeLessThan(60);
  // At the last stop of the path.
  await expect(light(page)).toHaveAttribute('aria-valuenow', '4039');
  await page.clock.runFor(30_000);
  await expect(light(page)).toHaveAttribute('aria-valuenow', '4039');

  await again.click();
  await expect(light(page)).toHaveAttribute('aria-valuenow', '0');
  await walkFor(12);
  await expect(light(page)).not.toHaveAttribute('aria-valuenow', '0');
});

test('stands still for a visitor who asked for less motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.clock.install();
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.clock.runFor(30_000);

  await expect(light(page)).toHaveAttribute('aria-valuenow', '0');
  await expect(
    page.getByRole('button', {name: 'Walk the path by itself'}),
  ).toBeVisible();
});

testWithAi('walks again over a finished plan', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await openPlanner(page);
  await plan(page).click();
  await expect(page.getByTestId('kit-total')).toBeVisible();
  await expect(light(page)).toHaveAttribute('aria-valuenow', '4110');

  await light(page).press('Home');
  await expect(light(page)).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByTestId('kit-total')).toBeVisible();
  await expect(map(page)).toContainText('Summit Anemometer');
});
