import {ask, assistant, expect, header, test, testWithAi} from './site';

test('keeps a question until the visitor connected an AI', async ({page}) => {
  const panel = assistant(page);
  await page.goto('/');
  await ask(page, 'Which compass works at night?');

  await expect(
    page.getByRole('dialog', {name: 'Connect your AI'}),
  ).toBeVisible();
  await page.keyboard.press('Escape');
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
