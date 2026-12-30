import {devices} from '@playwright/test';

import {ask, assistant, expect, test, testWithAi} from './site';

const viewport = {width: 390, height: 844};
test.use({viewport});
testWithAi.use({viewport});

test('connects from the menu', async ({page}) => {
  const connect = page.getByRole('dialog', {name: 'Connect your AI'});
  await page.goto('/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: 'Menu'}).click();
  await page.getByRole('button', {name: 'Connect your AI'}).click();
  await expect(connect).toBeVisible();
  // A real click, which fails when something keeps it from the window.
  await connect.getByRole('button', {name: 'Close'}).click();
  await expect(connect).toBeHidden();
  await expect(page.getByRole('button', {name: 'Menu'})).toBeVisible();
});

testWithAi('shows the page a link in the chat opens', async ({page}) => {
  await page.goto('/');
  await ask(page, 'Wind on a ridge under $150');
  await assistant(page)
    .getByRole('list', {name: 'Instruments in this answer'})
    .getByRole('link', {name: /Summit Anemometer/})
    .click();
  await expect(assistant(page)).toBeHidden();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'Summit Anemometer',
  );
});

test('offers no Safari where there is none', async ({page}) => {
  await page.goto('/');
  await ask(page, 'Which compass works at night?');
  await page.getByRole('dialog', {name: 'Connect your AI'}).waitFor();
  await page.keyboard.press('Escape');
  await expect(
    assistant(page).getByRole('button', {name: 'Connect your AI'}),
  ).toBeVisible();
  await expect(
    assistant(page).getByRole('link', {name: 'Open in Safari'}),
  ).toHaveCount(0);
});

test.describe('in Safari on an iPhone', () => {
  test.use({userAgent: devices['iPhone 15'].userAgent});

  test('takes over a question another browser sent along', async ({page}) => {
    await page.goto('/#aiconnect-draft=Which%20compass%20works%20at%20night');
    await expect(assistant(page).getByRole('textbox')).toHaveValue(
      'Which compass works at night',
    );
  });
});

test.describe('in another browser on an iPhone', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1',
  });

  test('sends a waiting question along to Safari', async ({page}) => {
    await page.goto('/');
    await ask(page, 'Which compass works at night?');
    await page.getByRole('dialog', {name: 'Connect your AI'}).waitFor();
    await page.keyboard.press('Escape');
    const safari = assistant(page).getByRole('link', {name: 'Open in Safari'});
    const question = 'aiconnect-draft=Which%20compass%20works%20at%20night%3F';
    await expect(safari).toHaveAttribute(
      'href',
      new RegExp(`^x-safari-http://[^/]+/#${question}$`),
    );

    // It opens the page the visitor is on, and not the one they asked on.
    await assistant(page).getByRole('button', {name: 'Close'}).click();
    await page.getByRole('button', {name: 'Menu'}).click();
    await page.getByRole('link', {name: 'Shop', exact: true}).first().click();
    await expect(page).toHaveURL('/catalog');
    await page.getByRole('button', {name: 'Ask Meridian'}).first().click();
    await expect(safari).toHaveAttribute(
      'href',
      new RegExp(`^x-safari-http://[^/]+/catalog#${question}$`),
    );
  });
});
