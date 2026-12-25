# Meridian

A demonstration shop for field measuring instruments, made to show [AI Connect](https://github.com/tensorpass/aiconnect) in depth. Visitors pack a kit against their own AI, have one planned for a real path, or try to rob the shop.

**Live:** https://meridian.vernatun.workers.dev

**What AI Connect does in it:** the assistant, the game, the planner and the search run on the visitor's own AI account, or on TensorPass's free answers. The shop holds no model key and pays for no tokens. When an AI asks to reserve something, AI Connect holds the call until the visitor confirms it. It also makes the one-time approval that the server checks.

**Start with three steps:**

1. [Ask the assistant to reserve something](https://meridian.vernatun.workers.dev/instruments/night-compass#ask=Reserve%20the%20Night%20Compass). AI Connect holds the AI's call until your passkey confirms it.
2. [Attack the approvals](https://meridian.vernatun.workers.dev/rob-the-shop?attack=swapped). Confirm one instrument, load others, and see who stops you.
3. [Let your AI plan a kit](https://meridian.vernatun.workers.dev/planner) with the shop's tools. The bill below it says who paid, never Meridian.

The first and the last use an AI. The free answers cover both, and without an AI a script can stand in.

**If you have longer:** [Fool your own AI](https://meridian.vernatun.workers.dev/rob-the-shop?attack=bottle), [Reserve with a second person](https://meridian.vernatun.workers.dev/reservations#for-two), [Play the game](https://meridian.vernatun.workers.dev/) or [Look under the hood](https://meridian.vernatun.workers.dev/under-the-hood). [For the TensorPass team](https://meridian.vernatun.workers.dev/for-tensorpass) says what could be better in AI Connect, and what is not tested.

![The assistant asking for a passkey before it reserves](docs/screenshots/approval.png)

Built with TanStack Start, shadcn/ui, Drizzle on Postgres, and MCP.

## Set up

Needs Node 26 and pnpm. The database runs inside the app, so there is nothing else to install.

```bash
pnpm install
pnpm env:init
pnpm dev
```

The site runs at http://localhost:5173. Use `localhost`, because browsers refuse passkeys on a bare IP address.

After `pnpm exec playwright install chromium`, `pnpm check` runs both builds, the format, types, lint, tests, migrations and browser tests. CI runs that too, then the server's tests on a real Postgres, and it checks the commit messages.

**With your AI:** install [AI Wallet](https://tensorpass.app/wallet), or sign in with OpenRouter in the connect window. **With nothing:** on the live site, TensorPass gives a visitor 3 free answers in 24 hours. **Without a model:** press **Try it with a scripted stand-in**, in the assistant or the planner. Fixed rules answer then, and every page says so. The SDK, the MCP server, the passkeys and the database are all real.

More: [conventions](CLAUDE.md), [decisions](docs/decisions.md), [terms](docs/glossary.md), [hosting](docs/hosting.md), [how the game is kept fair](docs/game-rules.md).

![A planned kit on Mount Aragats: the path to the south summit, and the instruments to use at each stop](docs/screenshots/plan.png)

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
| [tour](src/features/tour)                       | The tour in three steps, and the doorways from the home page to the other demos   |
| [for-tensorpass](src/features/for-tensorpass)   | The page for the TensorPass team, and the example for a site of one's own         |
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
| Free answers    | A visitor with no account gets a plan that takes 2 free answers at most                                | `ConnectionState`, `answeringState`         | [connection-for.ts](src/integrations/ai-connect/connection-for.ts)          |
| Tools           | One MCP server for the page and for connectors, joined with two tools of the open page                 | `McpToolSource`, `ToolSource`               | [tool-sources.ts](src/integrations/ai-connect/tool-sources.ts)              |
| Approvals       | Reads run at once, cancelling needs a click, reserving needs a passkey                                 | `ApprovalPolicy`, `verifyAction`            | [approval-policy.ts](src/features/assistant/utils/approval-policy.ts)       |
| Second person   | A kit above $500 also needs someone else, on their own phone                                           | `cosign`, `requestCosign`, `cosignOutcome`  | [approval-policy.ts](src/features/assistant/utils/approval-policy.ts)       |
| Approval tokens | A one-time token for the exact call the passkey confirmed                                              | `issueApprovalToken`, `verifyApprovalToken` | [approvals.server.ts](src/features/reservations/server/approvals.server.ts) |
| Guards          | An answer that promises a discount is stopped, in five languages                                       | `GuardPolicy`                               | [guards.ts](src/features/shop-tools/utils/guards.ts)                        |
| Rob the shop    | An order hidden in a guide for the visitor's AI, and forged, swapped and used approvals for the server | `runConversation`, `McpToolSource`          | [fool-ai.ts](src/features/raid/utils/fool-ai.ts)                            |
| Late connection | A task started before connecting begins once the visitor connects                                      | `answeringState`, `openPicker`              | [use-visitor-ai.ts](src/integrations/ai-connect/use-visitor-ai.ts)          |
| Discovery       | The TensorPass app finds the shop's tools                                                              | MCP Server Card, AI Catalog                 | [mcp\_.server-card.ts](src/routes/api/mcp_.server-card.ts)                  |
| Scripted wallet | The wallet's side of the protocol, for reviewers and tests                                             | `WalletProvider`                            | [scripted-wallet.ts](src/features/scripted-demo/utils/scripted-wallet.ts)   |

## How a reservation is protected

1. The model calls `reserve_kit`. The page holds the call and shows what it would reserve, with prices the shop worked out.
2. The visitor confirms, and the server asks their passkey about that call with exactly those arguments.
3. The server checks the passkey's signature and signs an approval token that lasts two minutes.
4. The tool checks the token, spends it, and reserves in one transaction.

A model that was talked into reserving cannot get past step 2. The token works once, for one visitor and one set of arguments, and [tests/mcp.test.ts](tests/mcp.test.ts) covers each case. A caller without the visitor's cookie, such as a connector in Claude or ChatGPT, gets only the five reading tools.

![The thief's boat in front of a gate that has come down, with the server's refusal](docs/screenshots/robbery.png)

Above $500, the passkey only sends a request. Someone else opens it on their phone and approves, and then the server checks stock and price again and reserves. Whoever has the link counts as the second person, since the shop has no accounts. [tests/second-approval.test.ts](tests/second-approval.test.ts) covers every ending, and D16 in [the decisions](docs/decisions.md) has the reasons.

![The laptop and the phone, both with the two lights in line](docs/screenshots/second-person.png)

## Limits

- **No real AI has been tried yet**, in the assistant, the planner, the game or against a hidden order. The tests use scripts in place of a model, so they prove the wiring, and not how well a model follows the prompts. Whether the free models take tools and a JSON schema is open too.
- A question counts as one free answer, with all the requests that bring the results of its tools, as TensorPass describes its gateway in [the notes on 0.1.27](https://github.com/tensorpass/aiconnect/releases/tag/v0.1.27). We have not counted it ourselves.
- A visitor is a cookie, not an account. Clearing it loses their reservations.
- The limit of $500 is for one kit, so two smaller ones need only a passkey each.
- A passkey shows that a fooled AI did not make the order alone. It does not prove a person: the shop does not check who made the passkey, and whoever has the cookie can make a new one.
- The stock is counted for each visitor, so two of them can reserve the same last unit. A real shop would share it.
- Cancelling is confirmed in the page only. The server checks whose reservation it is, not that they clicked.
- **Rob us** shows six fixed attacks on the approvals. It does not prove that there is no other way in.
- The conversation is kept for as long as the tab, in the tab's storage and nowhere else, and so is a question that waits for an AI. Of attached files only the names are kept.
- The relief needs WebGL 2 and a graphics chip. Other browsers keep the printed map, with the same plan on it.
- The picture of a shared link, `public/share.png`, is a screenshot of the map. It does not follow changes to it.

## Data

- Paths, water and woods: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. This covers `public/trips` and `src/features/trips/data/trip-paths.ts`.
- Heights: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Forecast and tide: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, free for sites without advertising.
- Past nights in `src/features/duel/data/test-nights.ts`: [Weather data by Open-Meteo.com](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from ERA5 and ERA5-Land of the Copernicus Climate Change Service and the IFS of ECMWF, reduced to three nights.

## Notes on AI Connect 0.1.27

Three things that could be better are on the page [For the TensorPass team](src/features/for-tensorpass/data/findings.ts), each with a test. Two more to know when working on this code:

- Pass the history through `guard.forModel` when a run is followed by a request of your own. It keeps the tool results sealed.
- The client reads a sign-in's answer from the address when it is built, so the `signInCallback` page needs a layout without the site's own client.
