import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { meridianMcp } from './server/mcpPlugin.ts';

export default defineConfig({
  plugins: [react(), meridianMcp()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
