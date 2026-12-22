# Meridian

A demonstration shop for field measuring instruments. Its search, kit planner and assistant run on the visitor's own AI account through [AI Connect](https://github.com/tensorpass/aiconnect), so the shop holds no model key and pays for no tokens.

TanStack Start, shadcn/ui, Drizzle on PGlite, MCP.

![The catalog, with each instrument on a chart where it is used](docs/screenshots/catalog.png)

## Set up

Needs Node 26 and pnpm. The database runs inside the app, so there is nothing else to install.

```bash
pnpm install
pnpm env:init
pnpm dev
```

The site runs at http://localhost:5173. Use `localhost`, because browsers refuse passkeys on a bare IP address. `pnpm exec playwright install chromium` once, then `pnpm check`, runs everything CI does.

Conventions and workflow: [CLAUDE.md](CLAUDE.md). Decisions: [docs/decisions.md](docs/decisions.md). Terms: [docs/glossary.md](docs/glossary.md).

## Try it

**With your AI:** install [AI Wallet](https://tensorpass.app/wallet), or sign in with OpenRouter in the connect window.

**Without an AI account:** press **Try it with a scripted stand-in** under the search box. Fixed rules answer in place of a model, and every page says so. The SDK, the MCP server, the passkeys and the database are all real.

Ask the assistant to:

- _Compare instruments for a river survey_
- _Reserve the Night Compass_, then confirm with a passkey
- _Cancel my reservation_

Then open **Under the hood** to see the connection, the model requests and the tool calls of the tab.

## How AI Connect is used

| Part            | What it shows                                                                                     | API                                         | Code                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------- |
| Assistant       | A chat of our own that stays open across pages, reads photos and PDFs, and shows the shop's cards | `useAiChat`, `useAttachments`               | [use-assistant-chat.ts](src/features/assistant/hooks/use-assistant-chat.ts) |
| Finder          | A description becomes filters the visitor sees and can remove                                     | `session.chat` with `responseFormat`        | [find-filters.ts](src/features/catalog/utils/find-filters.ts)               |
| Kit planner     | An agent loop over read-only tools, then a plan the shop checks                                   | `runConversation`, `createChatGuard`        | [plan-kit.ts](src/features/planner/utils/plan-kit.ts)                       |
| Tools           | One MCP server for the page and for connectors, joined with two tools of the open page            | `McpToolSource`, `ToolSource`               | [tool-sources.ts](src/integrations/ai-connect/tool-sources.ts)              |
| Approvals       | Reads run at once, cancelling needs a click, reserving needs a passkey                            | `ApprovalPolicy`, `verifyAction`            | [approval-policy.ts](src/features/assistant/utils/approval-policy.ts)       |
| Approval tokens | A one-time token for the exact call the passkey confirmed                                         | `issueApprovalToken`, `verifyApprovalToken` | [approvals.server.ts](src/features/reservations/server/approvals.server.ts) |
| Guards          | An answer that promises a discount is stopped                                                     | `GuardPolicy`                               | [guards.ts](src/features/shop-tools/utils/guards.ts)                        |
| Late connection | A task started before connecting begins once the visitor connects                                 | `answeringState`, `openPicker`              | [use-visitor-ai.ts](src/integrations/ai-connect/use-visitor-ai.ts)          |
| Discovery       | The TensorPass app finds the shop's tools                                                         | MCP Server Card, AI Catalog                 | [mcp\_.server-card.ts](src/routes/api/mcp_.server-card.ts)                  |
| Scripted wallet | The wallet's side of the protocol, for reviewers and tests                                        | `WalletProvider`                            | [scripted-wallet.ts](src/features/scripted-demo/utils/scripted-wallet.ts)   |

## How a reservation is protected

1. The model calls `reserve_kit`. The page holds the call and shows what it would reserve, with prices the shop worked out.
2. The visitor confirms, and the server asks their passkey about that call with exactly those arguments.
3. The server checks the passkey's signature and signs an approval token that lasts two minutes.
4. The tool checks the token, spends it, and reserves in one transaction.

A model that was talked into reserving cannot get past step 2. The token works once, for one visitor and one set of arguments; [tests/mcp.test.ts](tests/mcp.test.ts) covers each case. A caller without the visitor's cookie, such as a connector in Claude or ChatGPT, gets only the five reading tools.

![The assistant asking for a passkey before it reserves](docs/screenshots/approval.png)

## Deploy

```bash
docker build -t meridian .
docker run -p 5173:5173 -v meridian-data:/data -e APPROVAL_TOKEN_KEY="$(openssl rand -base64 32)" meridian
```

Keep the same `APPROVAL_TOKEN_KEY` between runs. Behind a reverse proxy, set `PUBLIC_ORIGIN` to the address visitors use and `TRUST_PROXY` to the proxy's own address, so the rate limit counts visitors and not the proxy. Every setting is in [.env.example](.env.example).

Run one instance with a disk: PGlite serves one process, and the rate limit is kept in memory.

## Limits

- The automated tests never call a real model. They prove the wiring, not how well a given model follows the prompts.
- A visitor is a cookie, not an account. Clearing it loses their reservations.
- Cancelling is confirmed in the page only. The server checks whose reservation it is, not that they clicked.
- The conversation goes along between pages and starts anew when the page is loaded again.
- Free answers and Sign in with TensorPass need a site key. Without one, AI Connect logs a warning to the console.

## Notes on AI Connect 0.1.26

Found while building, and not reported upstream.

- `useAiChat` and the ready-made chats do not expose token usage. `session.chat` returns it, so Under the hood shows tokens for the finder and the planner only.
- `runConversation` takes no generation options, so a structured answer after a tool loop needs its own `session.chat`. Pass the history through `guard.forModel` to keep the tool results sealed.
- The ready-made chat panel puts a `<header>` inside its dialog, which axe reports as a second banner. Our own chat does not.
- Continuing a turn that failed after its tools ran is only in the ready-made chats. With `useAiChat`, the visitor asks again in their own words.
- The client reads a sign-in's answer from the address when it is built, so the `signInCallback` page needs a layout without the site's own client.
