import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

import {expect, test} from '@playwright/test';

test('sends a visitor who comes without encryption on to HTTPS', async ({
  request,
}) => {
  const response = await request.get('/guides?a=1', {
    headers: {host: '127.0.0.1'},
    maxRedirects: 0,
  });

  expect(response.status()).toBe(308);
  expect(response.headers()['location']).toBe('https://127.0.0.1/guides?a=1');
});

test('counts the calls of each visitor, whatever else they send', async ({
  request,
}) => {
  const callFrom = async (address: string, forged: string) => {
    const response = await request.get('/api/mcp', {
      headers: {'cf-connecting-ip': address, 'x-forwarded-for': forged},
    });
    return response.status();
  };
  for (let count = 0; count < 120; count += 1) {
    await callFrom('192.0.2.1', `198.51.100.${count}`);
  }

  expect(await callFrom('192.0.2.1', '198.51.100.200')).toBe(429);
  expect(await callFrom('192.0.2.2', '198.51.100.200')).not.toBe(429);
});

test('brings the database up to date only over a direct address', async () => {
  const migrate = (address: string) =>
    promisify(execFile)('node', ['scripts/migrate.ts'], {
      env: {...process.env, MIGRATION_DATABASE_URL: address},
    });

  await expect(migrate('')).rejects.toThrow('MIGRATION_DATABASE_URL');
  await expect(
    migrate('postgres://ana@ep-calm-1-pooler.eu.example/shop'),
  ).rejects.toThrow('direct address');
  // A second time changes nothing.
  await migrate('postgres://postgres@127.0.0.1:5195/postgres');
});
