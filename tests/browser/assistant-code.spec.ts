import {test as plain} from '@playwright/test';

import type {Page} from '@playwright/test';

import {
  ask,
  assistant,
  expect,
  header,
  openPage,
  test,
  testWithAi,
} from './site';

const CODE = /\/assets\/assistant-(?!prompt|provider)[^/]*\.js/;
const button = (page: Page) =>
  header(page).getByRole('button', {name: 'Ask Meridian'});

test('fetches the assistant only when someone needs it', async ({page}) => {
  const fetched: Array<string> = [];
  page.on('request', (request) => {
    if (CODE.test(request.url())) fetched.push(request.url());
  });
  await page.goto('/catalog', {waitUntil: 'networkidle'});
  expect(fetched).toEqual([]);

  await button(page).click();
  await expect(assistant(page).getByRole('textbox')).toBeFocused();
  expect(fetched).toHaveLength(1);
});

// Without the check for a clean console, since a blocked file is an error there.
plain.describe('when the assistant does not load', () => {
  plain('the site goes on, and it can be tried again', async ({page}) => {
    await page.addInitScript(() =>
      sessionStorage.setItem('meridian:scripted-wallet', 'on'),
    );
    await page.route(CODE, (route) => route.abort());
    await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: 'Ask about it'}).click();
    const panel = assistant(page);
    await expect(panel.getByRole('alert')).toContainText('did not load');

    // Only the panel says so. The page and its links still work.
    await openPage(page, 'Under the hood');
    await expect(page.getByRole('heading', {level: 1})).toHaveText(
      'Under the hood',
    );
    await panel.getByRole('button', {name: 'Try again'}).click();
    await expect(
      panel.getByRole('button', {name: 'Load the page again'}),
    ).toBeVisible();

    await page.unroute(CODE);
    await panel.getByRole('button', {name: 'Try again'}).click();
    // The question from before was kept, and goes out now.
    await expect(panel).toContainText('Is the Night Compass right for me?');
    await expect(panel).toContainText('Answered by fixed rules');
  });
});

test('gives the focus back to what opened it', async ({page}) => {
  await page.goto('/instruments/night-compass', {waitUntil: 'networkidle'});
  const about = page.getByRole('button', {name: 'Ask about it'});
  for (const opener of [button(page), about]) {
    await opener.focus();
    await page.keyboard.press('Enter');
    if (opener === about) {
      // Its question opens the connect window too, which closes first and alone.
      const connect = page.getByRole('dialog', {name: 'Connect your AI'});
      await expect(connect).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(connect).toBeHidden();
      await assistant(page).getByRole('textbox').focus();
    }
    await expect(assistant(page).getByRole('textbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(assistant(page)).toBeHidden();
    await expect(opener).toBeFocused();
  }
});

test('gives the focus to its button when the opener is gone', async ({
  page,
}) => {
  await page.goto('/instruments/night-compass#ask=Reserve%20it', {
    waitUntil: 'networkidle',
  });
  await expect(assistant(page)).toBeVisible();
  await assistant(page).getByRole('button', {name: 'Close'}).click();
  await expect(button(page)).toBeFocused();
});

for (const [name, viewport] of [
  ['a phone', {width: 390, height: 844}],
  ['a laptop', {width: 1280, height: 720}],
] as const) {
  test(`a link opens it with a question, and sends nothing, on ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(
      '/instruments/night-compass#ask=Reserve%20the%20Night%20Compass',
    );
    const panel = assistant(page);
    await expect(panel.getByRole('textbox')).toHaveValue(
      'Reserve the Night Compass',
    );
    await expect(panel.getByRole('button', {name: 'Send'})).toBeInViewport({
      ratio: 1,
    });
    await expect(panel).toContainText('What are you looking for?');
    await expect(page).toHaveURL('/instruments/night-compass');

    // A reload opens nothing.
    await page.reload({waitUntil: 'networkidle'});
    await expect(panel).toBeHidden();
  });
}

test('goes on with the script while a question waits', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await ask(page, 'Compare instruments for a river');
  await page.getByRole('dialog', {name: 'Connect your AI'}).waitFor();
  await page.keyboard.press('Escape');
  await panel
    .getByRole('button', {name: 'Try it with a scripted stand-in'})
    .click();

  await expect(panel).toContainText('is the lightest');
  await expect(panel.getByText('Your question:')).toHaveCount(1);
});

test('lets go of a waiting question', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await ask(page, 'Compare instruments for a river');
  await page.getByRole('dialog', {name: 'Connect your AI'}).waitFor();
  await page.keyboard.press('Escape');
  await panel.getByRole('button', {name: 'New chat'}).click();
  await expect(panel).toContainText('What are you looking for?');
  await page.reload({waitUntil: 'networkidle'});
  await expect(panel).toBeHidden();
});

testWithAi('says what it looked up in words', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/');
  await ask(page, 'Compare instruments for a river');
  await expect(panel).toContainText(
    'Answered by fixed rules and not by an AI. Nobody paid.',
  );
  await expect(panel).toContainText('Searched the catalog for freshwater');
  await expect(panel).toContainText(
    /Compared [A-Z][\w ]+(?:, [A-Z][\w ]+)* and [A-Z]/,
  );
  await expect(panel).not.toContainText(/slugs|\[|\{/);
});
