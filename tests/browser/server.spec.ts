import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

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
  expect(file.headers()['cache-control']).toBe('max-age=31536000, immutable');

  const icon = await request.get('/favicon.svg');
  expect(icon.headers()['cache-control']).toBeUndefined();
});

test('closes the database when it is told to stop', async () => {
  const data = await mkdtemp(join(tmpdir(), 'meridian-'));
  const server = spawn('node', ['server.prod.mjs'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '5192',
      DATA_DIR: data,
      APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
    },
  });
  try {
    await expect(async () => {
      const health = await fetch('http://localhost:5192/api/health');
      expect(health.ok).toBe(true);
    }).toPass();
    // Postgres removes this file last, once everything is on the disk.
    expect(existsSync(join(data, 'postmaster.pid'))).toBe(true);

    server.kill('SIGTERM');
    await once(server, 'exit');
    expect(existsSync(join(data, 'postmaster.pid'))).toBe(false);
  } finally {
    server.kill('SIGKILL');
    await rm(data, {recursive: true});
  }
});
