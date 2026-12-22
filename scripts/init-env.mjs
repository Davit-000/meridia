import {randomBytes} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root = resolve(import.meta.dirname, '..');
const envPath = resolve(root, '.env');

if (existsSync(envPath)) {
  console.log('.env already exists, left unchanged.');
  process.exit(0);
}

const secret = randomBytes(32).toString('base64url');
const env = readFileSync(resolve(root, '.env.example'), 'utf8').replace(
  /^APPROVAL_TOKEN_KEY=.*$/m,
  `APPROVAL_TOKEN_KEY="${secret}"`,
);

writeFileSync(envPath, env, {encoding: 'utf8', mode: 0o600});
console.log('Created .env with a new APPROVAL_TOKEN_KEY.');
