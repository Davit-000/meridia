/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TENSORPASS_SITE_KEY?: string;
}

declare module 'cloudflare:workers' {
  export const env: {readonly HYPERDRIVE: {readonly connectionString: string}};
}
