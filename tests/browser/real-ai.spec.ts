import type {Page} from '@playwright/test';

import {expect, map, openPage, test} from './site';
import {connectStandIn, letItAnswer, signInWithoutPlan} from './stand-in-ai';

const offer = (page: Page) =>
  page.getByRole('region', {name: 'Your TensorPass plan'});

const pack = async (page: Page) => {
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  await page.getByRole('button', {name: 'Summit Anemometer'}).click();
};

const send = (page: Page) =>
  page.getByRole('button', {name: /^Now .* packs$/}).click();

const PLACES = {
  'the game': async (page: Page) => {
    await pack(page);
    return () => send(page);
  },
  'the planner': async (page: Page) => {
    await page.goto('/planner', {waitUntil: 'networkidle'});
    return () => page.getByRole('button', {name: 'Plan my kit'}).click();
  },
  'the finder': async (page: Page) => {
    await page.goto('/catalog', {waitUntil: 'networkidle'});
    await page.getByLabel('Name a reading').fill('Wind on a ridge');
    return () => page.getByRole('button', {name: 'Find with AI'}).click();
  },
};

test.describe('a TensorPass account without a plan', () => {
  for (const [name, open] of Object.entries(PLACES)) {
    test(`has a way on in ${name}`, async ({page}) => {
      const ask = await open(page);
      await signInWithoutPlan(page, {
        code: 'free_week_used',
        status: 429,
        subscription: 'none',
      });
      await ask();

      await expect(page.getByRole('main')).toContainText(
        'You have used this week’s free answers.'.replace('’', "'"),
      );
      await expect(offer(page)).toContainText('Plan One');
      await expect(offer(page)).toContainText('$10.50 a month');
      await page
        .context()
        .route('https://billing.test/**', (route) =>
          route.fulfill({body: 'Pay here'}),
        );
      const billing = page.waitForEvent('popup');
      await offer(page).getByRole('button', {name: 'Choose Plan One'}).click();
      await expect(await billing).toHaveURL('https://billing.test/?plan=one');

      await offer(page).getByRole('button', {name: 'Use another AI'}).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(offer(page)).toHaveCount(0);
    });
  }

  test('is told once the plan is active, and pays for nothing unasked', async ({
    page,
  }) => {
    const ask = await PLACES['the planner'](page);
    await signInWithoutPlan(page, {
      code: 'plan_inactive',
      status: 402,
      subscription: 'none',
    });
    await ask();
    await expect(offer(page)).toContainText('Plan One');

    await page.evaluate(() => {
      const {plansOfTensorPass} = window as unknown as {
        plansOfTensorPass: {status: string};
      };
      plansOfTensorPass.status = 'active';
      document.dispatchEvent(new Event('visibilitychange', {bubbles: true}));
    });
    await expect(offer(page)).toContainText('Your plan is active');
    await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
  });

  test('gets a link when TensorPass cannot be asked', async ({page}) => {
    const ask = await PLACES['the planner'](page);
    await signInWithoutPlan(page, {code: 'plan_inactive', status: 402});
    await ask();

    await expect(
      offer(page).getByRole('link', {name: 'See the plans at TensorPass'}),
    ).toHaveAttribute('href', 'https://plan.tensorpass.app');
  });

  test('is offered no plan for another failure', async ({page}) => {
    const ask = await PLACES['the planner'](page);
    await signInWithoutPlan(page, {code: 'provider_down', status: 503});
    await ask();

    await expect(page.getByText('is not answering right now')).toBeVisible();
    await expect(offer(page)).toHaveCount(0);
  });
});

test.describe('what waited for an AI', () => {
  const standIn = (page: Page) =>
    page.getByRole('button', {name: 'Try it with a scripted stand-in'}).first();

  test('is planned once the stand-in is on', async ({page}) => {
    await page.goto('/planner', {waitUntil: 'networkidle'});
    await expect(standIn(page)).toBeVisible();
    await page.getByRole('button', {name: 'Plan my kit'}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await standIn(page).click();

    await expect(
      page.getByText('The script is planning your kit'),
    ).toBeVisible();
  });

  test('is not planned when nobody asked for it', async ({page}) => {
    await page.goto('/planner', {waitUntil: 'networkidle'});
    await standIn(page).click();

    await expect(page.getByRole('complementary')).toContainText(
      'Scripted demo',
    );
    await expect(page.getByRole('button', {name: 'Plan my kit'})).toBeVisible();
    await expect(page.getByText('is planning your kit')).toHaveCount(0);
  });

  test('is offered again after a sign-in that left the page', async ({
    page,
  }) => {
    await pack(page);
    await send(page);
    await expect(page.getByRole('dialog')).toBeVisible();
    // The sign-in took the tab along, and the visitor comes back connected.
    await connectStandIn(page, {kits: [['trail-barometer']], name: 'Claude'});
    await page.reload({waitUntil: 'networkidle'});

    await expect(page.getByText('Your AI is connected')).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as unknown as {askedOfAi: Array<unknown>}).askedOfAi,
      ),
    ).toHaveLength(0);

    await page.getByRole('button', {name: 'Go on'}).click();
    await expect(page.getByRole('group', {name: 'Your Claude'})).toBeVisible();
  });

  test('is offered on its own path only', async ({page}) => {
    await pack(page);
    await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
    await page.getByRole('button', {name: 'Night Compass'}).click();
    await send(page);
    await expect(page.getByRole('dialog')).toBeVisible();
    await connectStandIn(page, {kits: [['trail-barometer']], name: 'Claude'});
    await page.reload({waitUntil: 'networkidle'});
    const offered = page.getByText('Your AI is connected');
    await expect(offered).toBeVisible();

    // Both paths have a kit, and the AI was asked for one of them.
    await page.getByRole('radio', {name: 'Mount Aragats'}).click();
    await expect(
      page.getByRole('button', {name: 'Now my Claude packs'}),
    ).toBeEnabled();
    await expect(offered).toHaveCount(0);

    // It is not lost on the way.
    await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
    await expect(offered).toBeVisible();
    await page.getByRole('button', {name: 'Go on'}).click();
    await expect(page.getByRole('group', {name: 'Your Claude'})).toBeVisible();
    await expect(page.getByRole('main')).toContainText('on Hornisgrinde');
  });

  test('is played on its own path when another was chosen since', async ({
    page,
  }) => {
    await page.goto('/', {waitUntil: 'networkidle'});
    await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
    await page.getByRole('button', {name: 'Pack my kit'}).click();
    await page.getByRole('button', {name: 'Night Compass'}).click();
    await page.getByRole('radio', {name: 'Mount Aragats'}).click();
    await page.getByRole('button', {name: 'Summit Anemometer'}).click();
    await send(page);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');

    await openPage(page, 'Plan a kit');
    await page.getByRole('radio', {name: 'Hornisgrinde'}).click();
    await standIn(page).click();
    await expect(page.getByRole('complementary')).toContainText(
      'Scripted demo',
    );
    await openPage(page, 'Play');

    await expect(page.getByRole('group', {name: 'The script'})).toBeVisible();
    await expect(page.getByRole('main')).toContainText('on Mount Aragats');
  });

  test('is forgotten when the visitor closes the window', async ({page}) => {
    await pack(page);
    await send(page);
    await page.keyboard.press('Escape');
    await connectStandIn(page, {kits: [['trail-barometer']], name: 'Claude'});
    await page.reload({waitUntil: 'networkidle'});

    await expect(
      page.getByRole('button', {name: 'Now my Claude packs'}),
    ).toBeVisible();
    await expect(page.getByText('Your AI is connected')).toHaveCount(0);
  });
});

test('counts the seconds while an AI packs', async ({page}) => {
  await connectStandIn(page, {
    kits: [['trail-barometer']],
    name: 'Claude',
    waits: true,
  });
  await pack(page);
  await send(page);

  const time = page.getByTestId('waiting-time');
  await expect(time).toHaveText(/^[2-9] s$/);
  // A screen reader is told once that it packs, and not every second.
  await expect(page.getByRole('status').filter({has: time})).toHaveCount(0);
  await letItAnswer(page);
  await expect(time).toHaveCount(0);
});

test('plans without a forecast that does not come', async ({page}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('meridian:scripted-wallet', 'on'),
  );
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.route('https://*.open-meteo.com/**', () => {});
  await page.goto('/planner', {waitUntil: 'domcontentloaded'});
  await expect(page.getByRole('banner').first()).toContainText('Your AI');
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  // Five seconds for the forecast, and then the lookups.
  await expect(page.getByText('The shop checked it:')).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByText('Works in the forecast')).toHaveCount(0);
  await expect(map(page)).toBeVisible();
});

test('says that a plan is ready until somebody has seen it', async ({page}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem('meridian:scripted-wallet', 'on'),
  );
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/planner', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Plan my kit'}).click();
  await page.getByRole('link', {name: 'Guides', exact: true}).first().click();

  const ready = page.getByText('Your plan is ready');
  await expect(ready).toBeVisible();
  await page.waitForTimeout(5_000);
  await expect(ready).toBeVisible();
  await expect(page.getByRole('button', {name: 'Close toast'})).toBeVisible();

  // Who finds the plan by themselves needs no message any more.
  await page
    .getByRole('link', {name: 'Plan a kit', exact: true})
    .first()
    .click();
  await expect(ready).toHaveCount(0);
});
