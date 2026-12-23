//  @ts-check

import {tanstackConfig} from '@tanstack/eslint-config';

const ROUTER_LINK = {
  name: '@tanstack/react-router',
  importNames: ['Link'],
  message: 'Use a link from #/components/router instead.',
};
const RELATIVE = {group: ['./*', '../*'], message: 'Use absolute #/ imports.'};

const ABOVE =
  'This layer must not know the ones above it: utils, hooks, integrations and db, then components, then features, then routes.';

/**
 * A pattern and not a glob, where # would start a comment.
 *
 * @param {Array<string>} layers
 */
const pathsIn = (...layers) => `^#/(${layers.join('|')})/`;

/** @param {Array<string>} layers */
const lazyImportOf = (...layers) => ({
  selector: `ImportExpression[source.value=/${pathsIn(...layers).replaceAll('/', '\\/')}/]`,
  message: ABOVE,
});

/**
 * Keeps files from importing these layers, whether at once or later on.
 *
 * @param {Array<string>} layers
 */
const without = (...layers) => ({
  'no-restricted-imports': [
    'error',
    {
      paths: [ROUTER_LINK],
      patterns: [RELATIVE, {regex: pathsIn(...layers), message: ABOVE}],
    },
  ],
  'no-restricted-syntax': ['error', lazyImportOf(...layers)],
});

/** HTML that a component of ours stands for. */
const COVERED =
  '/^(a|button|dd|dl|dt|h[1-6]|hr|input|label|li|ol|p|pre|select|strong|table|tbody|td|textarea|tfoot|th|thead|tr|ul)$/';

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
    rules: {
      'no-restricted-imports': [
        'error',
        {paths: [ROUTER_LINK], patterns: [RELATIVE]},
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: without('routes'),
  },
  {
    // The site's layout is the one part of components that shows features.
    files: ['src/components/layout/**/*.{ts,tsx}'],
    rules: without('routes'),
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/layout/**'],
    rules: without('features', 'routes'),
  },
  {
    files: ['src/{db,hooks,integrations,utils}/**/*.{ts,tsx}'],
    rules: without('components', 'features', 'routes'),
  },
  {
    // Registers the shared fields.
    files: ['src/integrations/form.ts'],
    rules: without('features', 'routes'),
  },
  {
    // `Text`, `Heading` and the others are the plain HTML of these.
    files: ['src/features/**/*.tsx', 'src/routes/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        lazyImportOf('routes'),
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
