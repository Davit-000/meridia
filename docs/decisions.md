# Decisions

Append-only. `D<n>` is product or architecture.

---

## D1 — One TanStack Start app

**Decided:** 2026-12-22

**Decision.** The same shape as manzelia: server functions instead of a separate API, features by domain, shadcn/ui. A short-lived Next.js version was replaced before it was merged, so the demo reads like the rest of our projects.

---

## D2 — Drizzle on PGlite

**Decided:** 2026-12-22

**Decision.** Postgres inside the app process, with the data in one folder. Someone trying the demo installs no database, and the schema and migrations are ordinary Postgres.

**Consequences:** one process at a time. A second instance needs a Postgres server, which means changing the driver in `src/db/client.server.ts`.

**Revisit if:** the demo has to run on a platform without a disk.

---

## D3 — A reservation needs a passkey, checked on the server

**Decided:** 2026-12-22

**Decision.** AI Connect's `verify` effect with a passkey, and its one-time approval tokens. The server signs a token only for the arguments the passkey confirmed, so a prompt injection can ask for a reservation but cannot make one. The first reservation creates the passkey, since there are no accounts.

The passkey proves that someone is there, not who they are. A visitor who lost theirs can make a new one with the cookie alone, since there is no account to recover it through.

Cancelling needs a click in the page and nothing on the server: it only affects the visitor's own reservation, and they can reserve again.

---

## D4 — A scripted wallet for people without an AI account

**Decided:** 2026-12-22

**Decision.** A wallet inside the page that speaks AI Connect's wallet protocol and answers from fixed rules. Reviewers see every feature without an account, and the browser tests run the real SDK, MCP server and approvals. It is off until the visitor turns it on, lasts for the tab, and is named on every page.

---

## D5 — AI Connect is pinned to an exact version

**Decided:** 2026-12-22

**Decision.** Other dependencies are `^` ranges. AI Connect breaks its API in patch releases (0.1.24 and 0.1.25 both did), so it is pinned and upgraded by hand with its changelog.

**Revisit if:** it reaches 1.0.

---

## D6 — The assistant is our own, on `useAiChat`

**Decided:** 2026-12-22

**Decision.** AI Connect's ready-made panel is replaced by shadcn's chat components on the `useAiChat` hook, so the chat looks and behaves like the rest of the site. AI Connect's connect window stays: people should recognise it from other sites.

**Consequences:** no dictation, and a conversation ends when the page is loaded again. Fixes that the SDK makes to its panel no longer reach us.

---

## D7 — Layers and components are kept by lint

**Decided:** 2026-12-22

**Decision.** Every feature has the same folders, layers import downwards only, and features use our components in place of plain HTML. The last two are lint rules, because a convention that only stands in a document wears off.
