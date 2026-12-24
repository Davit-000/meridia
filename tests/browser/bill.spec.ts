import type {Page} from '@playwright/test';

import AxeBuilder from '@axe-core/playwright';

import {expect, openPlanner, test, testWithAi} from './site';
import {
  connectPlanner,
  connectStandIn,
  letItAnswer,
  offerFreeAnswers,
} from './stand-in-ai';

const bill = (page: Page) => page.getByRole('region', {name: 'The bill'});
const noBill = (page: Page) => page.getByRole('region', {name: 'No bill'});
const again = (page: Page) =>
  page.getByRole('button', {name: 'Play again', exact: true});

const pack = async (page: Page) => {
  await page.getByRole('button', {name: 'Pack my kit'}).click();
  await page.getByRole('button', {name: 'Summit Anemometer'}).click();
};

const open = async (page: Page) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/', {waitUntil: 'networkidle'});
};

const send = (page: Page, rival = 'my Claude') =>
  page.getByRole('button', {name: `Now ${rival} packs`}).click();

test('adds up a game that the visitor’s account paid for', async ({page}) => {
  await connectStandIn(page, {kits: [['trail-barometer']], name: 'Claude'});
  await open(page);
  await pack(page);
  await send(page);

  await expect(bill(page)).toContainText('Meridian paid $0.00');
  await expect(bill(page)).toContainText('Paid by your Claude account');
  await expect(bill(page).getByRole('row')).toHaveText([
    '100,000 games like this, on a site’s own keyCost',
    'Claude Haiku 5.5$12',
    'Claude Sonnet 5.5$240',
    'Claude Opus 5.5$480',
    'gpt-6.1-sol$240',
  ]);
  await expect(bill(page)).toContainText(
    '1 model request, 900 tokens in, 60 out',
  );
  await expect(bill(page)).toContainText('list prices of 12 November 2026');
  await expect(
    bill(page).getByRole('link', {name: 'TensorPass’s cost study'}),
  ).toHaveAttribute(
    'href',
    'https://tensorpass.app/blog/studies/costs/cost-of-one-ai-answer',
  );
  await expect(bill(page).getByRole('listitem')).toHaveText([
    'Your Claude account',
    'This page',
    'The shop’s check',
  ]);
  await expect(bill(page)).toContainText(
    'The key stays with you, and Meridian has none.',
  );
  await expect(
    bill(page).getByRole('link', {name: 'Add this to your site'}),
  ).toHaveAttribute('href', 'https://tensorpass.app/docs/quickstart/react');
  // The opponent has the same name everywhere.
  await expect(page.getByRole('group', {name: 'Your Claude'})).toBeVisible();
  await expect(
    page.getByRole('region', {name: 'Your Claude’s kit'}),
  ).toBeVisible();
});

test('adds up a plan with everything that it asked', async ({page}) => {
  await connectPlanner(page, 'ChatGPT');
  await open(page);
  await openPlanner(page);
  await page.getByRole('button', {name: 'Plan my kit'}).click();

  await expect(page.getByTestId('kit-total')).toBeVisible();
  await expect(bill(page)).toContainText('Paid by your ChatGPT account');
  await expect(bill(page).getByRole('row')).toHaveText([
    '100,000 plans like this, on a site’s own keyCost',
    'Claude Haiku 5.5$75',
    'Claude Sonnet 5.5$1,500',
    'Claude Opus 5.5$3,000',
    'gpt-6.1-sol$1,500',
  ]);
  await expect(bill(page)).toContainText(
    /3 model requests, 6,000 tokens in, 300 out, \d+\.\d s/,
  );
  await expect(bill(page)).toContainText('The shop’s tools');
  await expect(page.getByRole('main')).toContainText(
    'Your ChatGPT: You walk by day.',
  );
});

test('guesses no tokens that the account did not report', async ({page}) => {
  await connectStandIn(page, {
    kits: [['trail-barometer']],
    name: 'Claude',
    usage: null,
  });
  await open(page);
  await pack(page);
  await send(page);

  await expect(bill(page)).toContainText('Meridian paid $0.00');
  await expect(bill(page)).toContainText(
    'Your Claude account did not report the tokens',
  );
  await expect(bill(page).getByText('1 model request')).toHaveText(
    '1 model request',
  );
  await expect(bill(page).getByRole('table')).toHaveCount(0);
  await expect(bill(page)).not.toContainText('100,000');
});

test('starts closed on a phone, with who paid in view', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await connectStandIn(page, {kits: [['trail-barometer']], name: 'Gemini'});
  await open(page);
  await pack(page);
  await send(page, 'my Gemini');

  await expect(bill(page)).toContainText('Meridian paid $0.00');
  await expect(bill(page)).toContainText('Paid by your Gemini account');
  await expect(bill(page).getByRole('table')).toHaveCount(0);
  await bill(page).getByRole('button', {name: 'The bill'}).click();
  await expect(bill(page)).toContainText('100,000 games like this');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

testWithAi('has no bill for the script, only an example', async ({page}) => {
  await open(page);
  await pack(page);
  await send(page, 'the script');

  await expect(noBill(page)).toContainText('No model ran, so there is no bill');
  await expect(page.getByRole('main')).not.toContainText('$0.00');
  await noBill(page).getByRole('button', {name: 'See an example bill'}).click();
  await expect(noBill(page)).toContainText(
    'An example, and not what happened here',
  );
  await expect(noBill(page)).toContainText('3,865 tokens in and 426 out');
  await expect(noBill(page)).toContainText('100,000 such answers');
  await expect(noBill(page)).toContainText('$1,199');
});

test('shows no bill for a game that was stopped', async ({page}) => {
  await connectStandIn(page, {
    kits: [['trail-barometer']],
    name: 'Claude',
    waits: true,
  });
  await open(page);
  await pack(page);
  await send(page);
  await expect(page.getByText('Your Claude is packing.')).toBeVisible();
  await page.getByRole('button', {name: 'Stop', exact: true}).click();
  await letItAnswer(page);

  await expect(
    page.getByRole('button', {name: 'Now my Claude packs'}),
  ).toBeVisible();
  await expect(bill(page)).toHaveCount(0);
  // The next game is fixed rules, and gets nothing of the one before.
  await page.getByRole('button', {name: 'Play against fixed rules'}).click();
  await expect(noBill(page)).toBeVisible();
  await expect(bill(page)).toHaveCount(0);
});

test('calls an opponent by any name, and only as text', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await connectStandIn(page, {
    kits: [['trail-barometer']],
    name: `<img src=x>${'W'.repeat(90)}`,
  });
  await open(page);
  await pack(page);
  const rival = `<img src=x>${'W'.repeat(12)}…`;
  await send(page, `my ${rival}`);

  await expect(
    page.getByRole('region', {name: `Your ${rival}’s kit`}),
  ).toBeVisible();
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(375);
});

test('says that TensorPass covered free answers', async ({page}) => {
  await open(page);
  const hint = page.getByText(/^\d free answers?.*, no sign-up$/);
  // Nothing is promised to a visitor who gets none.
  await expect(page.getByRole('button', {name: 'Pack my kit'})).toBeVisible();
  await expect(hint).toHaveCount(0);

  await offerFreeAnswers(page, {left: null, kit: ['trail-barometer']});
  await expect(hint).toHaveText('3 free answers, no sign-up');
  await pack(page);
  await send(page, 'the free AI');

  await expect(bill(page)).toContainText(
    'Covered by TensorPass, as free answers',
  );
  await expect(bill(page)).toContainText('TensorPass has the key');
  await expect(bill(page)).not.toContainText(/\byou(r)?\b(?! site)/i);
  await expect(page.getByRole('group', {name: 'The free AI'})).toBeVisible();

  // One game took one, so two are left.
  await again(page).click();
  await expect(page.getByRole('main')).toContainText(
    'You have 2 free answers left',
  );
});

for (const [left, words] of [
  [3, '3 free answers, no sign-up'],
  [2, '2 free answers left, no sign-up'],
  // A game can take two.
  [1, null],
  [0, null],
] as const) {
  test(`is true beside the button with ${left} left`, async ({page}) => {
    await open(page);
    await offerFreeAnswers(page, {left, kit: ['trail-barometer']});

    const hint = page.getByText('no sign-up');
    if (words) await expect(hint).toHaveText(words);
    else await expect(hint).toHaveCount(0);
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has an accessible bill in the ${colorScheme} theme`, async ({page}) => {
    await page.emulateMedia({colorScheme});
    await connectPlanner(page, 'Claude');
    await open(page);
    await openPlanner(page);
    await page.getByRole('button', {name: 'Plan my kit'}).click();
    await expect(bill(page)).toContainText('100,000 plans like this');

    const {violations} = await new AxeBuilder({page}).analyze();
    expect(violations.map(({id, nodes}) => `${id}: ${nodes[0]?.html}`)).toEqual(
      [],
    );
  });
}
