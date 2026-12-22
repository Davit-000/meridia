import {expect, test} from '@playwright/test';

test('lets no cache share a page, and keeps hashed files for good', async ({
  request,
}) => {
  const page = await request.get('/', {headers: {accept: 'text/html'}});
  expect(page.headers()).toMatchObject({
    'cache-control': 'no-store',
    'content-security-policy': expect.stringMatching(/'nonce-[\w-]+'/),
  });

  const [script] = /\/assets\/index-[\w-]+\.js/.exec(await page.text()) ?? [];
  const file = await request.get(script ?? '');
  expect(file.headers()['cache-control']).toMatch(
    /max-age=31536000, immutable$/,
  );

  const icon = await request.get('/favicon.svg');
  expect(icon.headers()['cache-control'] ?? '').not.toContain('immutable');
});
