import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  resolve: {tsconfigPaths: true},
  // Compiles server functions, so tests can call them through the real server.
  plugins: [
    tanstackStart({
      router: {generatedRouteTree: './generated/router/route-tree.gen.ts'},
    }),
  ],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/*.test.ts'],
    // Start learns about server functions while compiling them. A cached module
    // is not compiled again, and its functions would be unknown.
    fsModuleCache: false,
    // The first page a file opens compiles the whole app.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // The tests empty the database, so they take one only under this name.
    fileParallelism: !process.env.TEST_DATABASE_URL,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      DATA_DIR: 'memory://',
      APPROVAL_TOKEN_KEY: 'test-key-at-least-32-characters-long',
    },
  },
});
