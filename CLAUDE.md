# Meridian

Demonstration shop for field measuring instruments. It exists to show AI Connect (`@tensorpass/aiconnect`) used in depth: every AI feature runs on the visitor's own account. Read before deciding anything non-trivial:

- decisions (authoritative): `docs/decisions.md`
- vocabulary: `docs/glossary.md`

## Stack

One TanStack Start app, shaped like manzelia. Server functions are the API; routes under `src/routes/api` are only for callers that need a real URL.

| Path                               | Role                                                        |
| ---------------------------------- | ----------------------------------------------------------- |
| `src/routes`                       | File routes and page chrome                                 |
| `src/features/<domain>`            | Domain UI, forms and server code                            |
| `src/integrations/ai-connect`      | Client, tool sources, approvals, guards, structured answers |
| `src/integrations/mcp`             | The tool contract and the MCP server                        |
| `src/integrations/scripted-wallet` | A wallet that answers from fixed rules                      |
| `src/components/ui`                | shadcn/ui, added with the CLI                               |
| `src/db`                           | Drizzle schema and client; migrations in `drizzle/`         |
| `src/generated`                    | Generated and not committed: route tree                     |

## Invariants

- **The visitor's AI answers.** No model key and no model call on the server.
- **The shop does the arithmetic.** Prices, weights, totals and stock never come from a model's words.
- **Writes are checked on the server.** `reserve_kit` needs an approval token for exactly its arguments. The policy in the page is for the interface, not for security.
- **The tool contract is shared.** The server validates with the schemas in `src/integrations/mcp/tools.ts` and the interface reads with them.
- **The scripted wallet never passes for a model.** The page says so while it is on, and it sends no site key.

## Commands

- **Set up:** `pnpm install && pnpm env:init && pnpm exec playwright install chromium`
- **Run:** `pnpm dev` (http://localhost:5173)
- **Before done:** `pnpm check` (what CI runs: build, format, types, lint, tests, migrations, browser tests)
- **One test:** `pnpm vitest run <file>`, or `pnpm build && pnpm test:e2e <file>`
- **Schema change:** edit `src/db/schema`, then `pnpm db:generate --name <change>`. The app applies migrations when it starts.

`main` changes only through a PR. Commits follow Conventional Commits.

## Definition of done

- `pnpm check` passes, and a changed screen was looked at on a phone and a desktop, in both themes.
- New terms are in `docs/glossary.md`; new decisions are appended to `docs/decisions.md`.
