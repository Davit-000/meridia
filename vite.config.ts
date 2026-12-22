import {defineConfig} from 'vite';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import {devtools} from '@tanstack/devtools-vite';
import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import react, {reactCompilerPreset} from '@vitejs/plugin-react';
import {nitro} from 'nitro/vite';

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
    // The Node format works out the site's address in code the tests run, and not
    // in Vercel's own.
    process.env.VERCEL
      ? nitro({
          preset: 'vercel',
          vercel: {
            entryFormat: 'node',
            // PGlite, which only runs where there is a disk.
            functions: {excludeFiles: ['assets/{pglite,initdb}-*']},
          },
          // Bundled, it loses the polyfill it imports for its certificates.
          traceDeps: ['@simplewebauthn/server'],
        })
      : null,
    react(),
    babel({presets: [reactCompilerPreset()]}),
  ],
});
