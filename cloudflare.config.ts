import {bindings, defineConfig} from 'cf/config';

export default defineConfig({
  worker: {
    name: 'meridian',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/cloudflare.ts',
    observability: {enabled: true},
    env: {
      APPROVAL_TOKEN_KEY: bindings.secret(),
      // Cloudflare sets this header itself, whatever the caller sent.
      ADDRESS_HEADER: bindings.text('cf-connecting-ip'),
      HYPERDRIVE: bindings.hyperdrive({
        id: '5efa3eeb53f04ffd8f8033c3f63e246d',
        // Where `tests/support/cloudflare-host.ts` keeps the database.
        dev: {
          connectionString:
            'postgres://postgres:postgres@127.0.0.1:5195/postgres',
        },
      }),
    },
  },
});
