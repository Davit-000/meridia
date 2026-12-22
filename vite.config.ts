import {defineConfig} from 'vite';

import {cloudflare} from '@cloudflare/vite-plugin';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import {devtools} from '@tanstack/devtools-vite';
import {tanstackStart} from '@tanstack/react-start/plugin/vite';
import react, {reactCompilerPreset} from '@vitejs/plugin-react';

const forCloudflare = Boolean(process.env.CLOUDFLARE);

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: forCloudflare
      ? {'#/db/client.server': '/src/db/hyperdrive.server.ts'}
      : {},
  },
  // PGlite loads its WebAssembly from beside its own code, so it stays a package.
  ssr: forCloudflare ? {} : {external: ['@electric-sql/pglite']},
  plugins: [
    forCloudflare ? cloudflare({viteEnvironment: {name: 'ssr'}}) : null,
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
