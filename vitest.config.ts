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
    env: {
      DATA_DIR: 'memory://',
      APPROVAL_TOKEN_KEY: 'test-key-at-least-32-characters-long',
    },
  },
});
