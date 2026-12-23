import type {Page} from '@playwright/test';

import {faultsOf} from './map-names';
import {expect, map, test, testWithAi} from './site';

const start = async (page: Page, path = 'Mount Aragats') => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('radio', {name: path}).click();
  await page.getByRole('button', {name: 'Pack my kit'}).click();
};

const tile = (page: Page, name: string) => page.getByRole('button', {name});

const pack = async (page: Page, ...names: Array<string>) => {
  for (const name of names) await tile(page, name).click();
};

const points = (page: Page, side: 'mine' | 'theirs') =>
  page.getByTestId(`points-${side}`);

const again = (page: Page) => page.getByRole('button', {name: 'Play again'});

for (const [name, viewport] of [
  ['a phone', {width: 390, height: 844}],
  ['a laptop', {width: 1280, height: 720}],
] as const) {
  testWithAi.describe(`on ${name}`, () => {
    testWithAi.use({viewport});

    testWithAi('plays a whole game against the script', async ({page}) => {
      const asked: Array<string> = [];
      page.on('request', (request) => asked.push(request.url()));
      await start(page);
      const send = page.getByRole('button', {name: 'Now the script packs'});
      await expect(send).toBeDisabled();
      await pack(page, 'Clarity Tube', 'Summit Anemometer', 'Night Compass');
      await expect(page.getByText('$240 of $450')).toBeVisible();
      await expect(page.getByText('318 g of 400 g')).toBeVisible();
      // What no longer fits says by how much.
      await expect(tile(page, 'Ridge Altimeter')).toBeDisabled();
      await expect(tile(page, 'Ridge Altimeter')).toContainText('$30 too dear');
      await expect(send).toBeInViewport({ratio: 1});
      await send.click();

      // The night plays by itself, and looks like no forecast.
      await expect(page.getByRole('heading', {level: 1})).toHaveText(
        'The night of 25 September 2021',
      );
      await expect(map(page)).toBeInViewport({ratio: 0.9});
      const news = page.getByRole('group', {name: 'The game'});
      await expect(news).toContainText('15:00, 3.2 °C, gusts of 15.7 m/s');
      await expect(news).toContainText(
        'It works from 0 °C. The steepest part has -7.6 °C.',
      );
      await expect(again(page)).toBeVisible({timeout: 30_000});

      await expect(points(page, 'mine')).toContainText('22');
      await expect(points(page, 'theirs')).toContainText('30');
      await expect(news).toContainText('The script wins, 30 to 22');
      await expect(news).toContainText('The best possible kit brings 33.');
      await expect(news).toContainText('Fixed rules answered. No model ran');
      expect(asked.filter((url) => url.includes('archive'))).toEqual([]);
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(width).toBeLessThanOrEqual(viewport.width);
    });
  });
}

testWithAi('plays again with the kit as it was', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await start(page, 'Seven Sisters');
  await pack(page, 'Night Compass');
  await page.getByRole('button', {name: 'Now the script packs'}).click();
  await again(page).click();

  await expect(tile(page, 'Night Compass')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('main')).toContainText(
    'You have seen its worst night',
  );
  // It knows the night now, and leaves the tube at home.
  await page.getByRole('button', {name: 'Now the script packs'}).click();
  await expect(again(page)).toBeVisible();
  const other = page.getByRole('group', {name: 'The script'});
  await expect(other).toContainText('Trail Barometer');
  await expect(other).not.toContainText('Clarity Tube');

  // Another path is one press away.
  await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Pack for Hornisgrinde',
  );
});

testWithAi('reserves a kit after the game', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await start(page);
  // The forecast of the tests has 3 °C at the lake and -11 °C on the summit.
  await pack(page, 'Night Compass', 'Pocket Seismograph');
  await page.getByRole('button', {name: 'Now the script packs'}).click();

  const mine = page.getByRole('region', {name: 'Your kit'});
  await expect(mine).toContainText('Not for today’s forecast');
  await expect(mine.getByRole('button')).toHaveCount(0);
  const theirs = page.getByRole('region', {name: 'The script’s kit'});
  await expect(theirs).toContainText('Packed by a fixed rule, not an AI');
  await theirs.getByRole('button', {name: 'Reserve this kit'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();
});

testWithAi('does not play the night twice', async ({page}) => {
  await start(page);
  await pack(page, 'Night Compass');
  await page.getByRole('button', {name: 'Now the script packs'}).click();
  await page.getByRole('button', {name: 'Show who won'}).click();
  await expect(again(page)).toBeVisible();
  await page.getByRole('link', {name: 'Guides', exact: true}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Guides');
  await page.goBack();

  await expect(again(page)).toBeVisible({timeout: 2000});
  await page.getByRole('button', {name: 'Walk the path by itself'}).click();
  await expect(page.getByRole('button', {name: 'Show who won'})).toBeVisible();
});

test('keeps the budget in view over the tile that was tapped', async ({
  page,
}) => {
  await page.setViewportSize({width: 1280, height: 720});
  await start(page);
  const budget = page.getByText('$48 of $450');
  await tile(page, 'Slope Clinometer').click();
  // The tile keeps the focus, and slides below the bar.
  await budget.evaluate((bar) => {
    const box = (element: Element | null) => element!.getBoundingClientRect();
    window.scrollTo(0, 0);
    window.scrollBy(0, box(document.activeElement).top - box(bar).top + 20);
  });

  const isOnTop = await budget.evaluate((bar) => {
    const {left, top, width, height} = bar.getBoundingClientRect();
    const seen = document.elementFromPoint(left + width / 2, top + height / 2);
    return bar.contains(seen);
  });
  expect(isOnTop).toBe(true);
});

testWithAi('keeps the kit when the page is loaded again', async ({page}) => {
  await start(page);
  await pack(page, 'Night Compass', 'Slope Clinometer');
  await page.reload({waitUntil: 'networkidle'});

  await expect(page.getByText('$118 of $450')).toBeVisible();
});

test('plays without any AI', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await start(page, 'Hornisgrinde');
  await expect(tile(page, 'Play against fixed rules')).toBeDisabled();
  await pack(page, 'Summit Anemometer', 'Night Compass');
  await tile(page, 'Play against fixed rules').click();

  await expect(page.getByRole('group', {name: 'The game'})).toContainText(
    'No model ran',
  );
  await expect(
    page.getByRole('region', {name: 'The script’s kit'}),
  ).toContainText('Packed by a fixed rule, not an AI');
});

/** A wallet whose model packs over the budget, and then breaks off. */
const announceBrokenAi = () => {
  let asked = 0;
  const link = {
    connected: true,
    providerName: 'Broken AI',
    model: 'broken',
    reads: {image: false, pdf: false},
  };
  const detail = {
    isAIWallet: true,
    host: 'extension',
    onLink: () => () => {},
    request: async (method: string) => {
      if (method !== 'chat') return link;
      asked += 1;
      if (asked > 1) throw new Error('The connection broke off');
      const slugs = ['ridge-altimeter', 'pocket-seismograph'];
      const items = slugs.map((slug) => ({slug, reason: 'It is dear.'}));
      return {
        message: {role: 'assistant', content: JSON.stringify({items})},
        finishReason: 'stop',
        model: 'broken',
      };
    },
  };
  const announce = () =>
    window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
  window.addEventListener('aiwallet:request', announce);
  announce();
};

test('loses no kit when the AI fails halfway', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.addInitScript(announceBrokenAi);
  await start(page);
  await pack(page, 'Night Compass', 'Summit Anemometer');
  await page.getByRole('button', {name: 'Now my AI packs'}).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(tile(page, 'Night Compass')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('$200 of $450')).toBeVisible();
  // The game can still be played.
  await tile(page, 'Play against fixed rules').click();
  await expect(again(page)).toBeVisible();
});

/** A wallet whose model takes its time, until the test lets it answer. */
const announceSlowAi = () => {
  const link = {
    connected: true,
    providerName: 'Slow AI',
    model: 'slow',
    reads: {image: false, pdf: false},
  };
  const detail = {
    isAIWallet: true,
    host: 'extension',
    onLink: () => () => {},
    request: async (method: string) => {
      if (method !== 'chat') return link;
      await new Promise((resolve) =>
        window.addEventListener('test:answer', resolve, {once: true}),
      );
      const items = [{slug: 'ridge-altimeter', reason: 'It counts most.'}];
      return {
        message: {role: 'assistant', content: JSON.stringify({items})},
        finishReason: 'stop',
        model: 'slow',
        usage: {inputTokens: 900, outputTokens: 60},
      };
    },
  };
  const announce = () =>
    window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail}));
  window.addEventListener('aiwallet:request', announce);
  announce();
};

test('leaves a visitor alone who went on while the AI packs', async ({
  page,
}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.addInitScript(announceSlowAi);
  await start(page);
  await pack(page, 'Night Compass');
  await page.getByRole('button', {name: 'Now my AI packs'}).click();
  await expect(page.getByText('Your AI is packing.')).toBeVisible();
  // The button that was pressed is gone.
  await expect(page.getByRole('group', {name: 'The game'})).toBeFocused();

  const search = page.getByLabel('Name a reading, or describe the job');
  await search.fill('wind');
  await page.evaluate(() => window.scrollTo(0, 1800));
  const before = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.dispatchEvent(new Event('test:answer')));

  const other = page.getByRole('region', {name: 'Your AI’s kit'});
  await expect(other).toContainText('Why it was packed: It counts most.');
  await expect(search).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before / 2);
  await expect(page.getByRole('group', {name: 'The game'})).toContainText(
    '1 model request, 960 tokens. It ran on your account',
  );
});

for (const path of ['Mount Aragats', 'Seven Sisters', 'Hornisgrinde']) {
  testWithAi(`keeps names apart on the night of ${path}`, async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.emulateMedia({reducedMotion: 'reduce'});
    await start(page, path);
    await pack(page, 'Night Compass');
    await page.getByRole('button', {name: 'Now the script packs'}).click();
    await expect(again(page)).toBeVisible();

    await expect(map(page)).toContainText(/-\d+(\.\d)? °C/);
    await expect.poll(() => faultsOf(page)).toEqual([]);
  });
}
