import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {expect, test} from '@playwright/test';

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
      const health = await fetch('http://localhost:5192/api/health/database');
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
