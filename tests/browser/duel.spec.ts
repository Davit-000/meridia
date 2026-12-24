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

const again = (page: Page) =>
  page.getByRole('button', {name: 'Play again', exact: true});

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
      // What a card can bring stands on it.
      await expect(tile(page, 'Soil Moisture Probe')).toContainText(
        'Up to 18 points, 6 a stop',
      );
      await expect(tile(page, 'Stream Thermometer')).toContainText(
        '5 points, at the lake',
      );
      await pack(page, 'Soil Moisture Probe', 'Summit Anemometer');
      await pack(page, 'Night Compass');
      await expect(page.getByText('Your kit: up to 36 points')).toBeVisible();
      await expect(page.getByText('$275 of $500')).toBeVisible();
      await expect(page.getByText('280 g of 375 g')).toBeVisible();
      // What no longer fits says by how much.
      await expect(tile(page, 'Ridge Altimeter')).toBeDisabled();
      await expect(tile(page, 'Ridge Altimeter')).toContainText('$15 too dear');
      await expect(send).toBeInViewport({ratio: 1});
      await send.click();

      // The night plays by itself, and looks like no forecast.
      await expect(page.getByRole('heading', {level: 1})).toHaveText(
        'The night of 25 September 2021',
      );
      await expect(map(page)).toBeInViewport({ratio: 0.9});
      const news = page.getByRole('group', {name: 'The game'});
      await expect(news).toContainText('15:00, 3.2 °C, gusts of 15.7 m/s');
      await expect(news).toContainText('You both lose 12 points.');
      await expect(news).toContainText(
        'It works from 0 °C. The steepest part has -7.6 °C.',
      );
      // The map says it at the stop, and what each side can still reach falls.
      await expect(map(page)).toContainText('Out of both kits');
      await expect(map(page)).toContainText(
        'Works from 0 °C. Here it is -7.6 °C.',
      );
      await expect.poll(() => faultsOf(page)).toEqual([]);
      await expect(news).toContainText('can still reach 24');
      await expect(news).toContainText(
        'The script loses 10 points. The script is still ahead.',
      );
      await expect(again(page)).toBeVisible({timeout: 30_000});

      await expect(points(page, 'mine')).toContainText('24');
      await expect(points(page, 'theirs')).toContainText('40');
      await expect(news).toContainText('The script wins, 40 to 24');
      await expect(news).toContainText('The best possible kit brings 50.');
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
    'You have seen this night',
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
  await pack(page, 'Night Compass', 'Summit Anemometer');
  await page.getByRole('button', {name: 'Now the script packs'}).click();

  const theirs = page.getByRole('region', {name: 'The script’s kit'});
  await expect(theirs).toContainText('Packed by a fixed rule, not an AI');
  await expect(theirs).toContainText('Not for today’s forecast');
  await expect(theirs.getByRole('button')).toHaveCount(0);
  const mine = page.getByRole('region', {name: 'Your kit'});
  await mine.getByRole('button', {name: 'Reserve this kit'}).click();
  await expect(page.getByText(/^Reserved as MR-/)).toBeVisible();
});

testWithAi(
  'lists what stopped for who asked for less motion',
  async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await start(page, 'Hornisgrinde');
    await pack(page, 'Pace Rangefinder', 'Summit Anemometer');
    await page.getByRole('button', {name: 'Now the script packs'}).click();

    const list = page.getByRole('region', {name: /^What stopped/});
    await expect(list.getByRole('listitem')).toHaveText([
      /^15:00, stop 1: Dusk Lux MeterIt works from 0 °C. Mummelsee has -2.5 °C.The script loses 20 points./,
      /^06:00, stop 4: Pace RangefinderIt works from -10 °C. Seibelseckle has -14.9 °C.You lose 5 points./,
    ]);
    await expect(map(page).locator('[data-stop="3"]')).toContainText(
      '1 out here',
    );
  },
);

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
  const budget = page.getByText('$48 of $500');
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

  await expect(page.getByText('$118 of $500')).toBeVisible();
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

test('shows the night from its start on a small phone', async ({page}) => {
  await page.setViewportSize({width: 375, height: 667});
  await start(page, 'Seven Sisters');
  await pack(page, 'Soil Moisture Probe');
  // It stands at the very end of what is packed from.
  await tile(page, 'Play against fixed rules').click();

  await expect(page.getByRole('button', {name: 'Show who won'})).toBeVisible();
  await expect(map(page)).toBeInViewport({ratio: 0.9});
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
  await page.getByRole('button', {name: 'Now my Broken AI packs'}).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(tile(page, 'Night Compass')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('$200 of $500')).toBeVisible();
  // Half a game has no bill.
  await expect(page.getByRole('region', {name: 'The bill'})).toHaveCount(0);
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
  // On a phone, what they went on to lies far below the game.
  await page.setViewportSize({width: 390, height: 844});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.addInitScript(announceSlowAi);
  await start(page);
  await pack(page, 'Night Compass');
  await page.getByRole('button', {name: 'Now my Slow AI packs'}).click();
  await expect(page.getByText('Your Slow AI is packing.')).toBeVisible();
  // The button that was pressed is gone.
  await expect(page.getByRole('group', {name: 'The game'})).toBeFocused();

  const doorway = page.getByRole('main').getByRole('link', {name: /^Rob/});
  await doorway.focus();
  await page.evaluate(() => window.scrollTo(0, 1800));
  // The page notices with its next frames that the game is out of view. Nobody
  // scrolls and gets an answer within one of them.
  await page.evaluate(async () => {
    for (let frame = 0; frame < 5; frame += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  const before = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.dispatchEvent(new Event('test:answer')));

  const other = page.getByRole('region', {name: 'Your Slow AI’s kit'});
  await expect(other).toContainText('Why it was packed: It counts most.');
  await expect(doorway).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before / 2);
  await expect(page.getByRole('region', {name: 'The bill'})).toContainText(
    'Paid by your Slow AI account',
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
