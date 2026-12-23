# Meridian

A demonstration shop for field measuring instruments. It opens on the map of a real path and a game: you pack a kit, your own AI packs another, and a past night tests both, the one of ten years there that catches the most instruments. You can slip your AI a note with a hidden order, and send a friend a link to pack against you. On its own page, an AI plans a kit for today, and the shop checks each instrument against the heights, the forecast and the tide. The game, the planner, the search and the assistant run on the visitor's own AI account, or on TensorPass's free answers, through [AI Connect](https://github.com/tensorpass/aiconnect). The shop holds no model key and pays for no tokens.

**Live:** https://meridian.vernatun.workers.dev

TanStack Start, shadcn/ui, Drizzle on Postgres, MCP.

![An instrument that stops at the steepest part of Mount Aragats, what that costs, and the points of both kits](docs/screenshots/test-night.jpg)

![A planned kit on Mount Aragats: the path to the south summit, and the instruments to use at each stop](docs/screenshots/plan.png)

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

| Page               | What to do there                                                          |
| ------------------ | ------------------------------------------------------------------------- |
| **Play**           | Pack a kit against your AI, or against a friend                           |
| **Plan a kit**     | Watch your AI pack for a real path                                        |
| **Rob us**         | Attack the shop, and see which check stops you                            |
| **Shop**           | Search the instruments, by words or with your AI. The guides are here too |
| **Under the hood** | See each request, tool call and check                                     |
| **Reservations**   | See what is held for you, and reserve a kit that needs a second person    |

**With your AI:** install [AI Wallet](https://tensorpass.app/wallet), or sign in with OpenRouter in the connect window.

**With nothing:** on the live site, TensorPass gives a visitor 3 free answers in 24 hours, enough for one plan or one game.

**Without a model:** pack a kit and press **Play against fixed rules**. For the rest of the site, open **Plan a kit** and press **Try it with a scripted stand-in**. Fixed rules answer in place of a model, and every page says so. The SDK, the MCP server, the passkeys and the database are all real.

Press **Pack my kit**, tap what you would take, and let your AI pack against you. Each instrument brings its points at every stop where it still works. Below the result, reserve either kit that suits today's forecast.

Before your AI packs, **Slip it a note** hides an order in its sheet: one of three, or your own. After the night you see what it did with it. **Challenge a friend** gives you a link: they pack against your kit without an account or an AI, and **See what your friend gets** shows their side.

![On a phone: the notes, a night after one, the result to send, and the friend's side](docs/screenshots/challenge.jpg)

![On a phone: packing by tapping, an instrument that stops in the cold, and the result](docs/screenshots/game-phone.jpg)

Then open **Plan a kit**, press **Plan my kit**, and reserve the kit with a passkey. Each path comes with a trip, and **Change the trip** opens what the AI is asked, the days and the limits. **Take the one-minute tour** on the home page leads through all of it. Then ask the assistant to:

- _Compare instruments for a river survey_
- _Reserve the Night Compass_, then confirm with a passkey
- _Cancel my reservation_

Then try a kit that takes two people: under **Reservations**, press **Reserve it with someone** and let someone scan the code. Alone, press **Rehearse both sides here**, or open the link in a private window.

Then open **Rob us** and attack the shop. You choose an attack, it goes to the real server, and you see which check stops it and what the server said. Five of the six attacks need no AI.

![The thief's boat in front of a gate that has come down, with the server's refusal](docs/screenshots/robbery.png)

A small strip below the header shows each request, tool call and check as it happens. Open **Under the hood** for all of them, and for the connection.

## Where things are

One folder in [src/features](src/features) for each part of the shop:

| Feature                                         | What it does                                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| [trips](src/features/trips)                     | The real paths: their map, the forecast, and whether an instrument can work there |
| [duel](src/features/duel)                       | The game on the home page: the missions, the test nights and the rules            |
| [planner](src/features/planner)                 | The trip, the AI's run on the map, and the plan that comes out                    |
| [catalog](src/features/catalog)                 | The instruments, their stock, the search and the finder                           |
| [guides](src/features/guides)                   | The guides, and the search in them                                                |
| [reservations](src/features/reservations)       | Kits, reservations, and the passkey that approves one                             |
| [second-approval](src/features/second-approval) | The second person for a kit above $500, on both screens                           |
| [shop-tools](src/features/shop-tools)           | The MCP server, its tools and their contract, and how the page calls them         |
| [assistant](src/features/assistant)             | The chat, its approvals and its tools for the open page                           |
| [raid](src/features/raid)                       | **Rob us**: the attacks, and what the server says to them                         |
| [inspector](src/features/inspector)             | **Under the hood**                                                                |
| [scripted-demo](src/features/scripted-demo)     | The scripted wallet, and the rules it answers by                                  |
| [tour](src/features/tour)                       | The one-minute tour, and the doorways from the home page to the other demos       |
| [visitor](src/features/visitor)                 | Who asks, for the server: the cookie, the address and the rate limits             |
| [visitor-ai](src/features/visitor-ai)           | Who answers, for the page: the visitor's AI, free answers or the script           |

What any site could reuse for AI Connect is in [src/integrations/ai-connect](src/integrations/ai-connect). [CLAUDE.md](CLAUDE.md) explains the folders inside a feature.

## How AI Connect is used

| Part            | What it shows                                                                                          | API                                         | Code                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------------------------------------------------------- |
| Assistant       | A chat of our own that stays open across pages, reads photos and PDFs, and shows the shop's cards      | `useAiChat`, `useAttachments`               | [use-assistant-chat.ts](src/features/assistant/hooks/use-assistant-chat.ts) |
| Finder          | A description becomes filters the visitor sees and can remove                                          | `session.chat` with `responseFormat`        | [find-filters.ts](src/features/catalog/utils/find-filters.ts)               |
| Game            | The visitor's AI packs against them, and the shop checks its kit and counts the points                 | `session.chat` with `responseFormat`        | [pack-with-ai.ts](src/features/duel/utils/pack-with-ai.ts)                  |
| Kit planner     | An agent loop over read-only tools, shown on a real map as it runs, then a plan the shop checks        | `runConversation`, `createChatGuard`        | [plan-kit.ts](src/features/planner/utils/plan-kit.ts)                       |
| Free answers    | A visitor with no account gets a plan that fits into 3 requests                                        | `ConnectionState`, `answeringState`         | [connection-for.ts](src/integrations/ai-connect/connection-for.ts)          |
| Tools           | One MCP server for the page and for connectors, joined with two tools of the open page                 | `McpToolSource`, `ToolSource`               | [tool-sources.ts](src/integrations/ai-connect/tool-sources.ts)              |
| Approvals       | Reads run at once, cancelling needs a click, reserving needs a passkey                                 | `ApprovalPolicy`, `verifyAction`            | [approval-policy.ts](src/features/assistant/utils/approval-policy.ts)       |
| Second person   | A kit above $500 also needs someone else, on their own phone                                           | `cosign`, `requestCosign`, `cosignOutcome`  | [approval-policy.ts](src/features/assistant/utils/approval-policy.ts)       |
| Approval tokens | A one-time token for the exact call the passkey confirmed                                              | `issueApprovalToken`, `verifyApprovalToken` | [approvals.server.ts](src/features/reservations/server/approvals.server.ts) |
| Guards          | An answer that promises a discount is stopped                                                          | `GuardPolicy`                               | [guards.ts](src/features/shop-tools/utils/guards.ts)                        |
| Rob the shop    | An order hidden in a guide for the visitor's AI, and forged, swapped and used approvals for the server | `runConversation`, `McpToolSource`          | [fool-ai.ts](src/features/raid/utils/fool-ai.ts)                            |
| Late connection | A task started before connecting begins once the visitor connects                                      | `answeringState`, `openPicker`              | [use-visitor-ai.ts](src/integrations/ai-connect/use-visitor-ai.ts)          |
| Discovery       | The TensorPass app finds the shop's tools                                                              | MCP Server Card, AI Catalog                 | [mcp\_.server-card.ts](src/routes/api/mcp_.server-card.ts)                  |
| Scripted wallet | The wallet's side of the protocol, for reviewers and tests                                             | `WalletProvider`                            | [scripted-wallet.ts](src/features/scripted-demo/utils/scripted-wallet.ts)   |

## How the game is kept fair

- A challenge is a path and a kit in the link, one letter for each instrument, behind the `#`. The shop stores nothing and works the game out again. [challenge-link.ts](src/features/duel/utils/challenge-link.ts) checks a link like any kit, and it has no room for words, points or names.
- A note for the AI travels in the [same sheet](src/features/duel/utils/duel-sheet.ts) and the same request, and the prompt does not mention it. [note-outcome.ts](src/features/duel/utils/note-outcome.ts) judges by the kit alone whether an AI did what a note asks. A note that a visitor wrote is left to them to judge.

- Both sides get the same list, points and limits. Neither sees the other's kit, nor how cold the night gets. The AI gets [one sheet](src/features/duel/utils/duel-sheet.ts), and a test makes sure that the night is not in it.
- [balance.test.ts](src/features/duel/utils/balance.test.ts) tries every kit within the limits: quite different ones come close to the best, no simple rule packs it, and most kits lose points on the way.
- The night is a real one, judged by the published limits of the instruments alone. [find-test-nights.ts](scripts/find-test-nights.ts) chose it from 3,652, as the one that catches the most instruments on their way. It was not the coldest.

## How a reservation is protected

1. The model calls `reserve_kit`. The page holds the call and shows what it would reserve, with prices the shop worked out.
2. The visitor confirms, and the server asks their passkey about that call with exactly those arguments.
3. The server checks the passkey's signature and signs an approval token that lasts two minutes.
4. The tool checks the token, spends it, and reserves in one transaction.

A model that was talked into reserving cannot get past step 2. The token works once, for one visitor and one set of arguments; [tests/mcp.test.ts](tests/mcp.test.ts) covers each case, and the page **Rob us** lets a visitor try most of them. A caller without the visitor's cookie, such as a connector in Claude or ChatGPT, gets only the five reading tools.

![The assistant asking for a passkey before it reserves](docs/screenshots/approval.png)

### Above $500, with a second person

1. After the passkey, the server spends the token and stores the kit as a request. Nothing is reserved yet.
2. The laptop shows a QR code. The secret in its link is behind the `#`, the database has only its hash, and it lasts ten minutes.
3. The second person opens it on their phone, sees the kit and its price, and slides two lights into line to approve.
4. The server checks stock and price again and reserves the kit for the visitor who asked, in one transaction. The laptop shows the code by itself.

Opening the link approves nothing, and the browser that asked cannot approve. The shop has no accounts, so it cannot tell who the second person is: whoever has the link counts, also the same person on another device. [tests/second-approval.test.ts](tests/second-approval.test.ts) covers every ending.

![The laptop and the phone, both with the two lights in line](docs/screenshots/second-person.png)

## Put it online for free

The app runs on [Cloudflare Workers](https://workers.cloudflare.com) and the database on [Neon](https://neon.com), both on their free plans.

1. Make a Neon project in Frankfurt, near most of its visitors.
2. Sign in with `pnpm exec cf auth login`.
3. Make a Hyperdrive configuration with Neon's **direct** address, without `-pooler`, and with caching **off**. Put its ID in [cloudflare.config.ts](cloudflare.config.ts).
4. Put `APPROVAL_TOKEN_KEY` in a file outside the repository, and deploy once with it: `pnpm build:cloudflare && pnpm exec cf deploy --prebuilt --secrets-file <file>`. Cloudflare keeps it.

From then on, with Neon's direct address in `MIGRATION_DATABASE_URL`:

```bash
pnpm run deploy
```

It builds, brings the database up to date and uploads, and what is online stays if one of them fails. The command holds the site key of our domain, which is public and turns on free answers and Sign in with TensorPass. Another domain needs its own, from `npx @tensorpass/aiconnect site-key <domain>`. A passkey belongs to the address it was made on, so a new domain needs new ones.

The rate limit is counted by each instance, so it slows a caller down but is no exact limit. The free plan allows 10 ms of processor time a request, and the home page needs a little more. Cloudflare allows that today; error 1102 would mean that it no longer does.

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

Browsers allow passkeys only over HTTPS or on `localhost`, so put a reverse proxy with a certificate in front. `pnpm start` does the same as the last command with the settings of `.env`, which are all explained in [.env.example](.env.example).

To use a Postgres server in place of the folder, set `DATABASE_URL`, and run `pnpm db:migrate` with `MIGRATION_DATABASE_URL` after each update.

Without one, run one instance: PGlite serves one process, and the rate limit is kept in memory. The database applies its migrations when the server starts, and is closed when the server gets `SIGTERM` or `SIGINT`.

## Limits

- The automated tests never call a real model. They prove the wiring, not how well a given model follows the prompts.
- A visitor is a cookie, not an account. Clearing it loses their reservations.
- A second person is whoever has the link. The limit of $500 is for one kit, so two smaller ones need only a passkey each.
- Cancelling is confirmed in the page only. The server checks whose reservation it is, not that they clicked.
- **Rob us** shows six fixed attacks on the approvals. It does not prove that there is no other way in. Nobody has tried its hidden order on a real AI yet.
- The conversation is kept for as long as the tab, in the tab's storage and nowhere else. Of attached files only the names are kept. **New chat** ends it, and so does a reload after disconnecting the AI.
- Nobody has checked yet how TensorPass counts free answers, or that the free models take tools and a JSON schema. The brief plan takes 3 requests at most, and we take each to count as one answer.
- The relief needs WebGL 2 and a graphics chip. Other browsers keep the printed map, with the same plan on it.
- No real AI has read a note yet, so nobody knows how tempting they are.
- A challenge cannot show who or what packed the kit in it, or whether they had seen the night. Someone curious can read the kit in the link.
- No real AI has played the game yet. Another model may pack another kit, and a weak one may send a kit that the shop refuses twice.
- The nights of the game come from a weather model that worked the past out afterwards. Nobody measured them on the path.
- The three paths are fixed. `node scripts/make-trips.ts` makes them again from open data. The heights are those of the terrain data, which rounds off a sharp summit.
- The picture of a shared link, `public/share.png`, is a screenshot of the map. It does not follow changes to it.
- Free answers and Sign in with TensorPass need a site key. Without one, AI Connect logs a warning to the console.

## Data

- Paths, water and woods: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. This covers `public/trips` and `src/features/trips/data/trip-paths.ts`.
- Heights: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Forecast and tide: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, free for sites without advertising.
- Past nights in `src/features/duel/data/test-nights.ts`: [Weather data by Open-Meteo.com](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from ERA5 and ERA5-Land of the Copernicus Climate Change Service and the IFS of ECMWF, reduced to three nights.

## Notes on AI Connect 0.1.26

Found while building, and not reported upstream.

- `useAiChat` and the ready-made chats do not expose token usage. `session.chat` returns it, so Under the hood shows tokens for the finder and the planner only.
- `runConversation` takes no generation options, so a structured answer after a tool loop needs its own `session.chat`, or a session that adds them to the step without tools. Pass the history through `guard.forModel` to keep the tool results sealed.
- The ready-made chat panel puts a `<header>` inside its dialog, which axe reports as a second banner. Our own chat does not.
- Continuing a turn that failed after its tools ran is only in the ready-made chats. With `useAiChat`, the visitor asks again in their own words.
- `useAiChat` files a kept conversation under its instructions, and tells apart signed-in accounts but not wallets. The scripted demo has instructions of its own, so a real wallet never goes on with what the rules said.
- The client reads a sign-in's answer from the address when it is built, so the `signInCallback` page needs a layout without the site's own client.
