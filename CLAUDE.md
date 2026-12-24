# Meridian

Demonstration shop for field measuring instruments. It exists to show AI Connect (`@tensorpass/aiconnect`) used in depth: every AI feature runs on the visitor's own account. Read before deciding anything non-trivial:

- decisions (authoritative): `docs/decisions.md`
- vocabulary: `docs/glossary.md`

## Stack

One TanStack Start app: a folder for each domain, and shadcn/ui for the interface. Server functions are the API; routes under `src/routes/api` are only for callers that need a real URL.

| Path                          | Role                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `src/routes`                  | File routes: search, loader, head, and the page put together                 |
| `src/features/<domain>`       | Everything of one domain, in the folders below. The README lists the domains |
| `src/components/ui`           | shadcn/ui, added with the CLI                                                |
| `src/components/common`       | Our building blocks on shadcn: headings, cards with a title, alerts          |
| `src/components/fields`       | The fields of TanStack Form, registered in `src/integrations/form.ts`        |
| `src/components/theme`        | The light and the dark theme                                                 |
| `src/components/layout`       | The site's frame. The only part of components that shows features            |
| `src/components/router`       | `TextLink`, `ButtonLink`, `PlainLink` for `asChild`, `NavLink`               |
| `src/components/*.tsx`        | What the router shows for an error, a missing page and a slow one            |
| `src/integrations/ai-connect` | What any site could use with AI Connect. It knows nothing of the shop        |
| `src/integrations/*.ts`       | The setup of TanStack Form and TanStack Query, and how a page reads (D29)    |
| `src/hooks`, `src/utils`      | Hooks, and functions without React, that belong to no domain                 |
| `src/db`                      | Drizzle schema and client; migrations in `drizzle/`                          |
| `src/generated`               | Generated and not committed: route tree                                      |
| `tests`                       | Tests through the whole server, and `tests/browser` in a real browser        |

A feature uses the folders it needs, and no others:

| Folder                 | Holds                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `data`                 | Fixed content, such as the instruments                                                                           |
| `schemas`              | Zod schemas                                                                                                      |
| `server`               | `*.server.ts` modules, the `*.functions.ts` beside them with the server functions that call them, and middleware |
| `queries`, `mutations` | One TanStack Query hook per file                                                                                 |
| `hooks`                | Other hooks                                                                                                      |
| `forms/<name>-form`    | The form, its `.schema.ts`, and its `.setup.ts` with defaults and validators, where it has them                  |
| `drawings`             | What draws on a canvas: the scene, the renderer, the shaders                                                     |
| `utils`                | Functions without React, with their tests                                                                        |
| `views`                | Components                                                                                                       |

## Interface

- **Components first.** Features and routes use `components/ui`, `common` and `router`. Lint rejects plain HTML that a component covers (`p`, `h2`, `ul`, `button`, `table`, …). `div` and `section` are for layout.
- **New building blocks** go to `common`, made from shadcn parts, `cva` variants and `Slot`. Edit `components/ui` only for a deliberate design change.
- **`className` is for layout.** Looks come from variants and from the theme in `src/styles.css`.
- **Data** is read as D29 says for its kind. What is late gets a `SkeletonOf` the same size, and what failed a `FailedReading`, in its own place.
- **Widths** follow the page and not the window, since the open assistant takes some of it: use `@3xl/page:` and not `md:`.
- **Layers** import downwards only: routes, features, components, then db, hooks, integrations and utils. Lint checks this, for lazy imports too.

## Library guidance

- **TanStack:** load `react-start`, `react-router` or `router-query` before using one of their APIs. They ship with the installed packages.
- **Interface:** load `shadcn` before adding or composing components.
- **Tests and design:** `tdd` for a bug or new logic, `codebase-design` for the interface of a module.
- **Other libraries:** look up the docs of the installed version. For AI Connect, read the package itself.

## Invariants

- **The visitor's AI answers.** No model key and no model call on the server.
- **The shop does the arithmetic.** Prices, weights, totals and stock never come from a model's words.
- **Writes are checked on the server.** `reserve_kit` needs an approval token for exactly its arguments. The policy in the page is for the interface, not for security.
- **The tool contract is shared.** The server validates with the schemas in `src/features/shop-tools/schemas/tool-schemas.ts` and the interface reads with them.
- **Two databases, one schema.** PGlite on a developer's machine and in tests, Neon online. Nothing may rely on being the only process: the lock and the one-time tokens are in the database. A connection on Cloudflare lasts for one request.
- **The scripted wallet never passes for a model.** The page says so while it is on, it sends no site key, and its conversations never reach a real AI.

## Commands

- **Set up:** `pnpm install && pnpm env:init && pnpm exec playwright install chromium`
- **Run:** `pnpm dev` (http://localhost:5173)
- **Before done:** `pnpm check` (both builds, format, types, lint, tests, migrations, browser tests). CI also runs the server tests on Postgres, as below, and checks the commit messages
- **One test:** `pnpm vitest run <file>`, or `pnpm build && pnpm build:cloudflare && pnpm test:e2e <file>`
- **Server tests on Postgres:** `TEST_DATABASE_URL=<address> pnpm vitest run tests`. They empty that database
- **Schema change:** edit `src/db/schema`, then `pnpm db:generate --name <change>`. PGlite applies migrations when the app starts, and `pnpm run deploy` applies them to Neon first. The code that is still online has to work with the new schema.

`main` changes only through a PR. Commits follow Conventional Commits.

## Definition of done

- `pnpm check` passes, and a changed screen was looked at on a phone and a desktop, in both themes.
- New terms are in `docs/glossary.md`; new decisions are appended to `docs/decisions.md`.
