//  @ts-check

import {tanstackConfig} from '@tanstack/eslint-config';

export default [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/router/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-router',
              importNames: ['Link'],
              message:
                'Use TextLink or ButtonLink from #/components/router instead.',
            },
          ],
          patterns: [
            {group: ['./*', '../*'], message: 'Use absolute #/ imports.'},
          ],
        },
      ],
    },
  },
  {
    ignores: [
      'eslint.config.js',
      'dist/**',
      'src/generated/**',
      'src/components/ui/**',
      '.claude/**',
      // Written by the browser tests while the linter runs.
      'playwright-report/**',
      'test-results/**',
    ],
  },
];
