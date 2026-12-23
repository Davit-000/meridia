import {existsSync, readFileSync} from 'node:fs';
import {expect, it} from 'vitest';

import {AI_CONNECT_USES} from '#/features/inspector/data/ai-connect-uses';
import {DEFENCES} from '#/features/raid/data/defences';

/** The files that a Markdown file of ours links to. */
const linkedIn = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/\]\((?!https?:|#)([^)]+)\)/g)].map(
    ([, path]) => path!.replaceAll('\\', ''),
  );

it.each([
  ['Under the hood', AI_CONNECT_USES.map(({file}) => file)],
  ['Rob us', DEFENCES.map(({file}) => file)],
  ['the README', linkedIn('README.md')],
])('links only to files that exist: %s', (_where, files) => {
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((file) => !existsSync(file))).toEqual([]);
});
