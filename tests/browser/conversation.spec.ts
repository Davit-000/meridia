import {
  ask,
  assistant,
  expect,
  header,
  openPlanner,
  test,
  testWithAi,
} from './site';

test('keeps a question until the visitor connected an AI', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/');
  await ask(page, 'Which compass works at night?');

  const connect = page.getByRole('dialog', {name: 'Connect your AI'});
  await expect(connect).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(connect).toBeHidden();
  // The connect window closes alone, and the question is still there.
  await expect(panel).toContainText('Which compass works at night?');
  await expect(
    panel.getByRole('button', {name: 'Connect your AI'}),
  ).toBeVisible();
});

testWithAi('sends a waiting question once an AI answers', async ({page}) => {
  await page.goto('/');
  await header(page).getByRole('button', {name: 'Disconnect'}).click();
  await expect(
    header(page).getByRole('button', {name: 'Connect your AI'}),
  ).toBeVisible();

  await ask(page, 'Wind on a ridge under $150');
  await expect(assistant(page)).toContainText('These fit what you describe');
});

testWithAi('survives closing and links in answers', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/');
  await ask(page, 'Compare instruments for a river');
  await expect(panel).toContainText('is the lightest');

  await panel.getByRole('button', {name: 'Close'}).click();
  await expect(panel).toBeHidden();
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(panel).toContainText('is the lightest');

  await panel
    .getByRole('table')
    .getByRole('link', {name: 'Clarity Tube'})
    .click();
  await expect(page).toHaveURL(/clarity-tube/);
  await expect(panel).toContainText('is the lightest');

  await panel.getByRole('button', {name: 'New chat'}).click();
  await expect(panel).toContainText('What are you looking for?');
});

testWithAi('sends a file along, or lets it go', async ({page}) => {
  const panel = assistant(page);
  const attach = (name: string) =>
    panel.locator('input[type=file]').setInputFiles({
      name,
      mimeType: 'text/plain',
      buffer: Buffer.from('Wind on a ridge'),
    });
  await page.goto('/');
  await expect(header(page)).toContainText('Your AI');
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();

  await attach('unwanted.txt');
  await panel.getByRole('button', {name: 'Remove unwanted.txt'}).click();
  await expect(panel).not.toContainText('unwanted.txt');

  await attach('route.txt');
  await ask(page, 'Wind under $150');
  await expect(panel.getByRole('log')).toContainText('route.txt');
  await expect(panel).toContainText('These fit what you describe');
});

testWithAi('keeps a draft and its files when closed', async ({page}) => {
  const panel = assistant(page);
  const openChat = () =>
    header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await page.goto('/', {waitUntil: 'networkidle'});
  await openChat();
  await panel.getByRole('textbox').fill('Half a question');
  const files = await page.evaluateHandle(() => {
    const dropped = new DataTransfer();
    dropped.items.add(new File(['Wind'], 'dropped.txt', {type: 'text/plain'}));
    return dropped;
  });
  await panel.getByRole('textbox').dispatchEvent('drop', {dataTransfer: files});
  await expect(panel).toContainText('dropped.txt');

  await panel.getByRole('button', {name: 'Close'}).click();
  await expect(panel).toBeHidden();
  await openChat();
  await expect(panel.getByRole('textbox')).toHaveValue('Half a question');
  await expect(panel).toContainText('dropped.txt');
});

testWithAi('says when the AI cannot read a picture', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await panel.locator('input[type=file]').setInputFiles({
    name: 'ridge.png',
    mimeType: 'image/png',
    buffer: await page.screenshot(),
  });
  await ask(page, 'Wind under $150');
  await expect(panel.getByRole('log')).toContainText(
    'did not get one image or page',
  );
});

testWithAi(
  'takes a question from the page over an approval',
  async ({page}) => {
    const panel = assistant(page);
    await page.goto('/instruments/clarity-tube');
    await ask(page, 'Reserve the Night Compass');
    await expect(panel.getByRole('button', {name: 'Decline'})).toBeVisible();

    await page.getByRole('button', {name: 'Ask about it'}).click();
    await expect(panel).toContainText('Is the Clarity Tube right for me?');
    await expect(panel).toContainText('This was left without an answer');
  },
);

testWithAi('keeps the focus in the chat after an approval', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/');
  for (const name of ['Decline', 'Confirm with a passkey']) {
    await ask(page, 'Reserve the Night Compass');
    await panel.getByRole('button', {name}).press('Enter');
    await expect(panel.getByRole('button', {name})).toBeHidden();
    await expect(panel).toBeFocused();
  }
});

testWithAi(
  'keeps the conversation when the page loads again',
  async ({page}) => {
    const panel = assistant(page);
    await page.goto('/');
    await ask(page, 'Compare instruments for a river');
    await expect(panel).toContainText('is the lightest');
    // Back once the answer is complete. One cut off would be kept as stopped.
    await expect(panel.getByRole('button', {name: 'Send'})).toBeVisible();

    await page.reload({waitUntil: 'networkidle'});
    await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
    await expect(panel).toContainText('is the lightest');
  },
);

test('does not pass scripted answers on to a real AI', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/', {waitUntil: 'networkidle'});
  await openPlanner(page);
  await page
    .getByRole('button', {name: 'Try it with a scripted stand-in'})
    .click();
  await expect(header(page)).toContainText('Your AI: Scripted demo');
  await ask(page, 'Compare instruments for a river');
  await expect(panel).toContainText('is the lightest');
  await panel.getByRole('button', {name: 'Close'}).click();

  // The page that loads next finds the visitor's own wallet.
  await page.addInitScript(() => {
    const detail = {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => {},
      request: async () => ({connected: true, providerName: 'Own account'}),
    };
    window.addEventListener('aiwallet:request', () =>
      window.dispatchEvent(new CustomEvent('aiwallet:announce', {detail})),
    );
  });
  await page.getByRole('button', {name: 'Leave the demo'}).click();
  await expect(header(page)).toContainText('Your AI: Own account');
  await header(page).getByRole('button', {name: 'Ask Meridian'}).click();
  await expect(panel).toContainText('What are you looking for?');
});

testWithAi(
  'keeps the next question when an answer is stopped',
  async ({page}) => {
    await page.route('**/api/mcp', async (route) => {
      // Holds the answer back at its first lookup.
      if (route.request().postData()?.includes('tools/call')) return;
      await route.continue();
    });
    await page.goto('/', {waitUntil: 'networkidle'});
    await ask(page, 'Compare instruments for a river');
    const panel = assistant(page);
    const stop = panel.getByRole('button', {name: 'Stop'});
    await expect(stop).toBeVisible();
    await panel.getByRole('textbox').fill('Half a question');

    await stop.click();
    await expect(panel.getByRole('button', {name: 'Send'})).toBeVisible();
    await expect(panel.getByRole('textbox')).toHaveValue('Half a question');
  },
);
