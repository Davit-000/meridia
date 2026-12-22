//  @ts-check

import {tanstackConfig} from '@tanstack/eslint-config';

const ROUTER_LINK = {
  name: '@tanstack/react-router',
  importNames: ['Link'],
  message: 'Use a link from #/components/router instead.',
};
const RELATIVE = {group: ['./*', '../*'], message: 'Use absolute #/ imports.'};

/** @param {Array<string>} layers */
const above = (...layers) => ({
  // A pattern and not a glob, where # would start a comment.
  regex: `^#/(${layers.join('|')})/`,
  message:
    'This layer must not know the ones above it: utils and integrations, then components, then features, then routes.',
});

/** @param {Array<{regex: string, message: string}>} patterns */
const restrictImports = (...patterns) => ({
  'no-restricted-imports': [
    'error',
    {paths: [ROUTER_LINK], patterns: [RELATIVE, ...patterns]},
  ],
});

/** HTML that a component of ours stands for. */
const COVERED =
  '/^(a|button|dd|dl|dt|h[1-6]|hr|input|label|li|ol|p|select|strong|table|tbody|td|textarea|tfoot|th|thead|tr|ul)$/';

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
    rules: restrictImports(),
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: restrictImports(above('routes')),
  },
  {
    // The site's layout is the one part of components that shows features.
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/router/**', 'src/components/layout/**'],
    rules: restrictImports(above('features', 'routes')),
  },
  {
    files: ['src/integrations/**/*.{ts,tsx}', 'src/utils/**/*.ts'],
    // Registers the shared fields.
    ignores: ['src/integrations/form.ts'],
    rules: restrictImports(above('components', 'features', 'routes')),
  },
  {
    files: ['src/features/**/*.tsx', 'src/routes/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `JSXOpeningElement[name.name=${COVERED}]`,
          message:
            'Use a component from #/components/ui, common or router instead of plain HTML.',
        },
      ],
    },
  },
  {
    ignores: [
      'eslint.config.js',
      'dist/**',
      '.cloudflare/**',
      'src/generated/**',
      'src/components/ui/**',
      '.claude/**',
      // Written by the browser tests while the linter runs.
      'playwright-report/**',
      'test-results/**',
    ],
  },
];
