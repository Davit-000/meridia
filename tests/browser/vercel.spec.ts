import {execFile, spawn} from 'node:child_process';
import {promisify} from 'node:util';

import {expect, test} from '@playwright/test';

const HOST = 'meridian.vercel.app';
const DATABASE = 'postgres://postgres@127.0.0.1:5195/postgres';

test('knows its public address behind the proxy', async ({request}) => {
  const headers = {host: HOST, accept: 'text/html'};
  const page = await request.get('/', {headers});
  expect(page.headers()['set-cookie']).toContain('; Secure');

  const card = await request.get('/api/mcp/server-card', {headers});
  expect(await card.json()).toMatchObject({
    remotes: [{url: `https://${HOST}/api/mcp`}],
  });

  const statusFor = async (origin: string) => {
    const response = await request.post('/api/mcp', {
      headers: {host: HOST, origin},
    });
    return response.status();
  };
  expect(await statusFor(`https://${HOST}`)).not.toBe(403);
  expect(await statusFor('https://other.vercel.app')).toBe(403);
});

test('counts the calls of each visitor and not of the proxy', async () => {
  const host = spawn('node', ['tests/support/vercel-host.ts'], {
    env: {
      ...process.env,
      PORT: '5196',
      VERCEL: '1',
      APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
      RATE_LIMIT_PER_MINUTE: '1',
    },
  });
  const callFrom = async (address: string) => {
    const response = await fetch('http://localhost:5196/api/mcp', {
      method: 'POST',
      headers: {'x-test-address': address, 'x-forwarded-for': '192.0.2.99'},
    });
    return response.status;
  };
  try {
    await expect(async () => {
      expect((await fetch('http://localhost:5196/api/health')).ok).toBe(true);
    }).toPass();
    expect(await callFrom('192.0.2.1')).not.toBe(429);
    expect(await callFrom('192.0.2.1')).toBe(429);
    expect(await callFrom('192.0.2.2')).not.toBe(429);
  } finally {
    host.kill();
  }
});

test.describe('the last step of a deploy', () => {
  const deploy = (changes: Record<string, string>) =>
    promisify(execFile)('node', ['scripts/migrate.ts'], {
      env: {
        ...process.env,
        VERCEL: '1',
        VERCEL_ENV: 'preview',
        APPROVAL_TOKEN_KEY: 'browser-test-key-at-least-32-characters',
        DATABASE_URL: DATABASE,
        DATABASE_URL_UNPOOLED: DATABASE,
        ...changes,
      },
    });

  test('keeps a preview off the production database', async () => {
    await expect(deploy({})).rejects.toThrow('set to the production database');
    // The same data at another address, as a branch is.
    const branch = DATABASE.replace('127.0.0.1', 'localhost');
    await deploy({DATABASE_URL_UNPOOLED: branch});
  });

  for (const name of [
    'APPROVAL_TOKEN_KEY',
    'DATABASE_URL',
    'DATABASE_URL_UNPOOLED',
  ]) {
    test(`stops without ${name}`, async () => {
      await expect(deploy({[name]: ''})).rejects.toThrow(name);
    });
  }
});
