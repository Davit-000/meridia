// Every check CI runs. The builds go first and alone: they write src/generated,
// dist and .cloudflare, which the others read. The rest only read, so they run
// together.
import {spawn} from 'node:child_process';

const run = (script) =>
  new Promise((resolve) => {
    const started = performance.now();
    const child = spawn('pnpm', ['run', script], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', (error) => resolve(report(script, started, 1, error)));
    child.on('close', (code) => resolve(report(script, started, code, output)));
  });

const report = (script, started, code, output) => {
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`${code === 0 ? '✓' : '✗'} ${script} (${seconds}s)`);
  if (code !== 0) console.error(String(output));
  return code === 0;
};

if (!(await run('build')) || !(await run('build:cloudflare'))) process.exit(1);

const results = await Promise.all(
  ['format:check', 'typecheck', 'lint', 'test', 'db:check', 'test:e2e'].map(
    run,
  ),
);
process.exit(results.every(Boolean) ? 0 : 1);
