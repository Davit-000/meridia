# meridia

[meridia](https://github.com/Davit-000/meridia) is Meridian Instruments, a small catalog and docs site whose chat answers on the visitor's own AI account through [AI Connect](https://github.com/tensorpass/aiconnect), TensorPass's open source SDK.

The shop holds no model key. A visitor connects ChatGPT, Claude, Gemini, OpenRouter, or another account in AI Wallet. The page then streams the answer, shows each tool call, and draws the catalog and docs the tools returned as cards.

This demo was built against `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react` **0.1.26**, from the published packages, the [docs](https://tensorpass.app/docs), and the SDK source.

## What it shows

- A React chat built with `useAiChat`, not only a drop-in module, so the site owns the layout.
- The SDK connect window (`ConnectButton` / `AiConnectProvider`) for the not-connected, waiting, error, and connected states.
- Streaming answers, a Stop button, and a retry for a failed turn.
- Five read-only site tools, served by an MCP server at `/api/mcp` and read in the page by `McpToolSource`.
- Structured tool results rendered as instrument and doc cards.
- The connected account name and model in the header. The wallet chooses the model; the site displays it.

| Tool | What the model uses it for |
| --- | --- |
| `list_filters` | Categories, environments, and the price ceiling `search_catalog` accepts |
| `search_catalog` | Instruments matching the filters the visitor named |
| `get_instrument` | One instrument, by the slug a search returned |
| `search_docs` | Calibration, batteries, shipping, and how to read an instrument |
| `get_doc` | The full text of one doc |

## Screenshots

The catalog and the chat before a visitor connects:

![Catalog and the Ask Meridian panel before connecting](docs/screenshots/catalog.png)

The connect window, which offers AI Wallet and, without the extension, OpenRouter:

![AI Connect window on a browser without AI Wallet](docs/screenshots/connect.png)

A narrow layout, with Ask Meridian in the header so the button does not cover the catalog:

![Catalog on a narrow screen](docs/screenshots/mobile.png)

Live answers need AI Wallet, or an OpenRouter sign-in, in the browser that opens the page. This environment has neither, so the screenshots stop at the real connect flow.

## Run it

You need Node.js 20 or later.

```bash
git clone https://github.com/Davit-000/meridia.git
cd meridia
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). AI Wallet serves `localhost` and `127.0.0.1`.

1. Install [AI Wallet](https://tensorpass.app/wallet) and connect an AI account in the wallet.
2. Click **Connect your AI** and approve this site.
3. Ask a question, such as “A navigation instrument for an alpine ridge under $250”.

Without the extension, the same window offers **Sign in with OpenRouter**. A TensorPass site key is optional for that path. To offer **Sign in with TensorPass** and the free answers, copy `.env.example` to `.env.local` and set `VITE_TENSORPASS_SITE_KEY`. Create a key with `npx @tensorpass/aiconnect site-key localhost`.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

`npm run preview` serves the production build, including the MCP route.

## Architecture

```
Browser
  Chat panel  --useAiChat-->  AI Wallet  -->  visitor's provider
       |                         ^
       | McpToolSource           | streamed text and tool calls
       v
  POST /api/mcp   (Vite dev and preview middleware)
       |
       +-- list_filters, search_catalog, get_instrument, search_docs, get_doc
              |
              +-- src/catalog, src/docs   (the same functions the unit tests call)
```

- `src/main.tsx` creates one `AiConnect` client and wraps the app in `AiConnectProvider`.
- `src/ui/ChatPanel.tsx` runs the conversation. `McpToolSource` is created once, outside render, as the docs ask.
- `server/mcpServer.ts` answers MCP over Streamable HTTP, one server per POST, and returns 405 for GET. The docs say a 405 on GET is expected: the client opens a stream, and a stateless server declines it.
- Tool arguments are checked in `src/tools/args.ts`. A bad category or a non-numeric price becomes an error the model can correct, instead of a silent empty search.
- `src/tools/parseResults.ts` turns the raw tool text on each turn into cards. A `Tool error:` result, or JSON that is not an instrument or a doc, draws no card.

The chat uses `answering`, not only `connected`. With a site key, TensorPass can answer a visitor who has neither the wallet nor a signed-in account, and `connected` stays false in that state.

## What I learned about the SDK

- The useful React surface for a custom UI is `AiConnectProvider`, `useAiConnect`, `ConnectButton`, and `useAiChat`. The ready-made modules (`AiChatPanel`, `AiChatPopup`, and the rest) already stream, show tool calls, and take `mcp` or `tools`. A site that wants its own cards can stay on the hook and read `turn.tools`.
- `useAiChat` does not take a response format. Structured answers in this demo come from tool results, which is the path the MCP guide documents.
- The wallet ignores a `model` field on requests that arrive through an AI SDK. Model choice lives in the wallet. The site can show `providerName` and `model` from the connected state.
- Any object with `listTools` and `callTool` is a tool source. MCP is the path that also serves the same catalog to a connector. This demo uses MCP in the page and keeps the in-memory source for tests.
- `send` does nothing until `answering` is true. A question asked before the connection has to be held and sent after the visitor connects. The built-in modules already do that; a custom chat has to do it itself.
- Answers are Markdown. `linkAllowed` says which links the guard will let the page draw.

## Notes from reading the SDK

These are observations from building against 0.1.26. They are not filed upstream.

- The repository's only runnable example is `examples/web-components`. The React path is documented, and `apps/demo` is a full playground, but there is no small React + Vite starter.
- The React quickstart's custom chat sample gates the form on `connected`. Free answers set `answering` while `connected` is still false, so that sample would hide the chat the free answers are meant to serve.
- `McpToolSource` reports tool progress to itself and does not surface it. A custom UI can show that a call is running, and not how far it has got.
- Creating a site key needs a TensorPass sign-in. A local demo can run without one; the console then warns that free answers and Sign in with TensorPass stay off.
