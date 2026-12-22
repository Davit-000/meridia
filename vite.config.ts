import {defineConfig} from 'vite';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import {devtools} from '@tanstack/devtools-vite';
import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import react, {reactCompilerPreset} from '@vitejs/plugin-react';

export default defineConfig({
  resolve: {tsconfigPaths: true},
  // PGlite loads its WebAssembly from beside its own code, so it stays a package.
  ssr: {external: ['@electric-sql/pglite']},
  plugins: [
    devtools({removeDevtoolsOnBuild: true}),
    tailwindcss(),
    tanstackStart({
      router: {
        generatedRouteTree: './generated/router/route-tree.gen.ts',
      },
    }),
    react(),
    babel({presets: [reactCompilerPreset()]}),
  ],
});
