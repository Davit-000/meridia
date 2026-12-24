import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {expect, it} from 'vitest';

import {FINDINGS} from '#/features/for-tensorpass/data/findings';
import {MAIN_USES} from '#/features/for-tensorpass/data/main-uses';
import {AI_CONNECT_USES} from '#/features/inspector/data/ai-connect-uses';
import {DEFENCES} from '#/features/raid/data/defences';

/** The files that a Markdown file of ours links to, from the root. */
const linkedIn = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/\]\((?!https?:|#)([^)]+)\)/g)].map(
    ([, path]) => join(dirname(file), path!.replaceAll('\\', '')),
  );

it.each([
  ['Under the hood', AI_CONNECT_USES.map(({file}) => file)],
  ['Rob us', DEFENCES.map(({file}) => file)],
  ['the TensorPass page', MAIN_USES.map(({file}) => file)],
  ['its findings', FINDINGS.map(({test}) => test)],
  ['the README', linkedIn('README.md')],
  ['the decisions', linkedIn('docs/decisions.md')],
  ['hosting', linkedIn('docs/hosting.md')],
  ['the rules of the game', linkedIn('docs/game-rules.md')],
])('links only to files that exist: %s', (_where, files) => {
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((file) => !existsSync(file))).toEqual([]);
});
