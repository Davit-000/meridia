# Hosting

The demo runs in two ways: on Cloudflare with Neon, as online, or as one Node process with a folder.

## Put it online for free

The app runs on [Cloudflare Workers](https://workers.cloudflare.com) and the database on [Neon](https://neon.com), both on their free plans.

1. Make a Neon project in Frankfurt, near most of its visitors.
2. Sign in with `pnpm exec cf auth login`.
3. Make a Hyperdrive configuration with Neon's **direct** address, without `-pooler`, and with caching **off**. Put its ID in [cloudflare.config.ts](../cloudflare.config.ts).
4. Put `APPROVAL_TOKEN_KEY` in a file outside the repository, and deploy once with it: `pnpm build:cloudflare && pnpm exec cf deploy --prebuilt --secrets-file <file>`. Cloudflare keeps it.

From then on, with Neon's direct address in `MIGRATION_DATABASE_URL`:

```bash
pnpm run deploy
```

It builds, brings the database up to date and uploads, and what is online stays if one of them fails. The command holds the site key of our domain, which is public and turns on free answers and Sign in with TensorPass. Another domain needs its own, from `npx @tensorpass/aiconnect site-key <domain>`. A passkey belongs to the address it was made on, so a new domain needs new ones.

The rate limit is counted by each instance, for a visitor and for their address, so it slows a caller down but is no exact limit. The free plan allows 10 ms of processor time a request, and the home page needs a little more. Cloudflare allows that today; error 1102 would mean that it no longer does.

## Run it on a server

Needs Node 26, pnpm and a disk that stays. In the project's folder:

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm build
```

```bash
NODE_ENV=production DATA_DIR=/var/lib/meridian APPROVAL_TOKEN_KEY="<your key>" node server.prod.mjs
```

| Variable                   | What it is for                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `APPROVAL_TOKEN_KEY`       | Required. Signs the approval tokens. Make it once with `openssl rand -base64 32` and keep it           |
| `DATA_DIR`                 | The folder of the database, on the disk that stays. `./.data` without it                               |
| `PORT`                     | `5173` without it                                                                                      |
| `PUBLIC_ORIGIN`            | The address visitors use, such as `https://shop.example`. Needed behind a reverse proxy                |
| `TRUST_PROXY`              | The proxy's own address, so the rate limit counts visitors and not the proxy                           |
| `VITE_TENSORPASS_SITE_KEY` | Optional, and read by `pnpm build`. It is public and turns on free answers and Sign in with TensorPass |

Browsers allow passkeys only over HTTPS or on `localhost`, so put a reverse proxy with a certificate in front. `pnpm start` does the same as the last command with the settings of `.env`, which are all explained in [.env.example](../.env.example).

To use a Postgres server in place of the folder, set `DATABASE_URL`, and run `pnpm db:migrate` with `MIGRATION_DATABASE_URL` after each update.

Without one, run one instance: PGlite serves one process, and the rate limit is kept in memory. The database applies its migrations when the server starts, and is closed when the server gets `SIGTERM` or `SIGINT`.
