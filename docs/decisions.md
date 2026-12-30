# Decisions

Append-only. `D<n>` is product or architecture. An old decision gets a status line when a later one changes it, and its text stays.

- [D1: One TanStack Start app](#d1--one-tanstack-start-app)
- [D2: Drizzle on PGlite](#d2--drizzle-on-pglite) (online replaced by D11)
- [D3: A reservation needs a passkey, checked on the server](#d3--a-reservation-needs-a-passkey-checked-on-the-server)
- [D4: A scripted wallet for people without an AI account](#d4--a-scripted-wallet-for-people-without-an-ai-account)
- [D5: AI Connect is pinned to an exact version](#d5--ai-connect-is-pinned-to-an-exact-version)
- [D6: The assistant is our own, on `useAiChat`](#d6--the-assistant-is-our-own-on-useaichat)
- [D7: Layers and components are kept by lint](#d7--layers-and-components-are-kept-by-lint)
- [D8: A conversation lasts as long as the tab](#d8--a-conversation-lasts-as-long-as-the-tab)
- [D9: No Docker, one Node process](#d9--no-docker-one-node-process)
- [D10: Agent skills are in the repository](#d10--agent-skills-are-in-the-repository)
- [D11: Online on Cloudflare and Neon, both free](#d11--online-on-cloudflare-and-neon-both-free)
- [D12: The kit is planned on the chart of the home page](#d12--the-kit-is-planned-on-the-chart-of-the-home-page) (replaced by D17 and D22)
- [D13: Free answers get a brief plan](#d13--free-answers-get-a-brief-plan) (how they are counted: D31)
- [D14: The chart rises to an island](#d14--the-chart-rises-to-an-island) (replaced by D17)
- [D15: Visitors may try to rob the shop](#d15--visitors-may-try-to-rob-the-shop)
- [D16: A dear kit needs a second person](#d16--a-dear-kit-needs-a-second-person)
- [D17: The map is a real path, and the shop checks against it](#d17--the-map-is-a-real-path-and-the-shop-checks-against-it)
- [D18: Drawings have a folder, and the second person a feature](#d18--drawings-have-a-folder-and-the-second-person-a-feature)
- [D19: The map is the first screen](#d19--the-map-is-the-first-screen)
- [D20: The visitor plays against their own AI](#d20--the-visitor-plays-against-their-own-ai)
- [D21: A game can be sent, and an AI can be tempted](#d21--a-game-can-be-sent-and-an-ai-can-be-tempted)
- [D22: Each menu entry has a page](#d22--each-menu-entry-has-a-page)
- [D23: A bill after each game and plan](#d23--a-bill-after-each-game-and-plan)
- [D24: The demo says what AI Connect does](#d24--the-demo-says-what-ai-connect-does) (its path replaced by D27)
- [D25: Answers are read with patience, and failures say why](#d25--answers-are-read-with-patience-and-failures-say-why)
- [D26: One visitor cannot spoil the shop for the others](#d26--one-visitor-cannot-spoil-the-shop-for-the-others)
- [D27: Three steps, and the assistant comes first](#d27--three-steps-and-the-assistant-comes-first)
- [D28: The page holds up on slow phones and with lost parts](#d28--the-page-holds-up-on-slow-phones-and-with-lost-parts) (what fails to be read: D29)
- [D29: One way to read each kind of data](#d29--one-way-to-read-each-kind-of-data)
- [D30: Everyday words, and offers in five languages](#d30--everyday-words-and-offers-in-five-languages)
- [D31: AI Connect 0.1.27, and a question counts once](#d31--ai-connect-0127-and-a-question-counts-once) (version: D32)
- [D32: AI Connect 0.1.30, and a sign-out empties the question](#d32--ai-connect-0130-and-a-sign-out-empties-the-question) (corrected by D33)
- [D33: Our own way to Safari](#d33--our-own-way-to-safari)

---

## D1 — One TanStack Start app

**Decided:** 2026-12-22

**Decision.** One app whose server functions are its API, with a folder for each domain and shadcn/ui for the interface. There is no separate API to keep in step with the pages. A short-lived Next.js version was replaced before it was merged.

---

## D2 — Drizzle on PGlite

**Decided:** 2026-12-22

**Status:** in force for a developer's machine and for tests. Online it is Postgres on Neon since D11, and any Postgres server works.

**Decision.** Postgres inside the app process, with the data in one folder. Someone trying the demo installs no database, and the schema and migrations are ordinary Postgres.

**Consequences:** one process at a time. A second instance needs a Postgres server, which means changing the driver in `src/db/client.server.ts`.

**Revisit if:** the demo has to run on a platform without a disk.

---

## D3 — A reservation needs a passkey, checked on the server

**Decided:** 2026-12-22

**Status:** in force. D26 corrects what a passkey proves.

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

**Status:** in force. D8 corrects how long a conversation lasts.

**Decision.** AI Connect's ready-made panel is replaced by shadcn's chat components on the `useAiChat` hook, so the chat looks and behaves like the rest of the site. AI Connect's connect window stays: people should recognise it from other sites.

**Consequences:** no dictation, and a conversation ends when the page is loaded again. Fixes that the SDK makes to its panel no longer reach us.

---

## D7 — Layers and components are kept by lint

**Decided:** 2026-12-22

**Decision.** Every feature has the same folders, layers import downwards only, and features use our components in place of plain HTML. The last two are lint rules, because a convention that only stands in a document wears off.

---

## D8 — A conversation lasts as long as the tab

**Decided:** 2026-12-22

**Decision.** Corrects a consequence of D6, which says that a conversation ends when the page is loaded again. AI Connect 0.1.26 keeps it in the tab's storage and takes it back, and we leave that on: a reload loses nothing.

**Consequences:** the scripted demo has instructions of its own. AI Connect files a conversation under them, and a real AI would otherwise go on with what the rules said.

---

## D9 — No Docker, one Node process

**Decided:** 2026-12-22

**Decision.** The server runs as `node server.prod.mjs` with a folder on a disk. The database is inside the process, so an image had nothing to bring along but Node.

---

## D10 — Agent skills are in the repository

**Decided:** 2026-12-22

**Decision.** `shadcn`, `codebase-design`, `correct` and `tdd` are copies pinned to a commit, listed in `.claude/skills/UPSTREAM.md`. The TanStack skills are links to the installed packages, so they always match the version in use.

---

## D11 — Online on Cloudflare and Neon, both free

**Decided:** 2026-12-23

**Decision.** Revises D2 for the site online: Cloudflare Workers keep no files, so the database there is Postgres on Neon, reached through Hyperdrive. Everywhere else the app still uses PGlite, so developing and testing need nothing installed.

`src/db/hyperdrive.server.ts` takes the place of the database module in the build for Cloudflare, because a connection there belongs to one request. Hyperdrive's cache is off: it would show old stock, and hide a passkey that was just made. `pnpm run deploy` builds, brings the database up to date and uploads.

Vercel was built first and dropped. Cloudflare holds our other project too, and Vercel's free plan forbids a site that earns money. The browser tests run on both builds, the one for Cloudflare in its own runtime. A Node process with a folder (D9) still works.

**Consequences:** the free plan allows 10 ms of processor time a request. The home page took 15 to 20 ms and a first request up to 380 ms, and Cloudflare let all of about 850 through, but promises nothing. The rate limit is counted by each instance, so it slows a caller down but is no exact limit. New columns have to work with the code that is still online while a deploy ends.

**Revisit if:** visitors see error 1102, which means the processor time ran out.

---

## D12 — The kit is planned on the chart of the home page

**Decided:** 2026-12-23

**Status:** replaced. The map is a real path since D17, and the planner has a page of its own since D22.

**Decision.** The home page asks for one thing, a trip, and the chart shows its kit being planned. `/planner` leads there now. The finder moved to the catalog below, beside the list that it filters.

Everything on the chart comes from the run: a mark lights up when a tool result holds its instrument, and the line is drawn when the shop has accepted the plan. A reason for leaving something out is the AI's own or a check by the shop, and the page says which. Where nobody gave one, it says that.

The plan belongs to the site and not to the page, so it goes on while the visitor looks around, and ends when the tab is closed or loaded again.

**Consequences:** the visitor's AI may answer with no kit at all, where the shop used to insist on one instrument.

---

## D13 — Free answers get a brief plan

**Decided:** 2026-12-23

**Status:** in force, except for the counting. TensorPass now counts a question and not each request, so a brief plan starts with 2 left: see D31.

**Decision.** TensorPass gives a visitor without an account 3 free answers in 24 hours. A plan used to take 3 to 9 requests to the model. What answers through TensorPass gets a brief plan of 3 at most: one for the lookups, one for the plan, and one to correct it. It does not start with fewer than 3 left, and offers to connect an account instead.

AI Connect 0.1.26 sends every request to the model as an answer of its own, with nothing that ties the steps of one question together, so we take each to count. Its documentation does not say. A TensorPass account without a plan has 5 free answers a week and looks the same as one with a plan, so both get the brief one.

The offer says that free models may train on what the visitor writes, as TensorPass's documentation does.

**Revisit if:** TensorPass says how it counts, or that an account has a plan.

---

## D14 — The chart rises to an island

**Decided:** 2026-12-23

**Status:** replaced by D17, which draws real ground. The renderer is still our own.

**Decision.** Corrects how D12 looked: marks that light up on a flat drawing did not show an AI at work. The chart is now a relief that the visitor's browser draws with WebGL 2. The AI's light flies to each instrument that a lookup returned, the camera goes along, and fog clears where it was. The route is drawn after that.

The light only spaces out what already happened, so the chart can be a few seconds behind. The requests and the time in the line below it are the real ones.

We wrote the renderer ourselves, about 300 lines, in place of a 3D library of several hundred kilobytes. It loads after the page and adds nothing to the server's work. The server still sends the printed chart, which stays where a browser has no WebGL 2 or needs more than 40 ms for one picture. The marks are the same links in both.

**Consequences:** the coast is in the code twice, as a drawing and as the heights made from it. A visitor who asked for less motion gets the island with everything in place at once.

---

## D15 — Visitors may try to rob the shop

**Decided:** 2026-12-23

**Decision.** The page `/rob-the-shop` lets a visitor attack our approvals, since a refusal they caused themselves says more than a promise. Each attack is a call to the MCP server that everything else uses. The boat passes a gate only when the server's own refusal shows that its check was passed, and an answer we do not know counts as no result.

Nothing was opened for it: there is no endpoint, switch or token that the shop did not have. A real approval comes from the visitor's passkey. AI Connect spends a token only when every other check has passed, so a swapped kit leaves the approval good, and the honest order can use it afterwards.

The hidden order is put into the guide's text in the page, on its way from the tool to the visitor's AI. It is in no shared guide and is not stored. The AI has the assistant's instructions, guards and approvals, and gets 3 requests at most. The scripted wallet obeys every order that it understands, and the page says so.

The picture is a flat canvas of our own. It needs no 3D graphics and no library, and the list of defences below it says the same in words. On a machine that cannot keep up, it draws fewer dots and lies still between the boat's moves, so that the page stays quick.

**Consequences:** the page reads the server's refusals by their words, and `tests/raid.test.ts` fails when they change. An approval of another visitor and an expired one are left out, because one visitor cannot show the first honestly, and the second takes two minutes of waiting.

---

## D16 — A dear kit needs a second person

**Decided:** 2026-12-23

**Status:** in force. D18 corrects the largest budget of the example trips, which is $500 and not $450, and gave the code a folder of its own. D26 corrects what a passkey proves.

**Decision.** A kit above $500 is reserved only after the visitor's passkey and the yes of a second person on another device. The server decides by its own prices, in `reserve` itself, so no way to reserve goes around it. The example trips stay below: the largest budget is $450. AI Connect's `cosign` does it in the chat, and the page's buttons take the same path.

The passkey's token is spent when the request is stored, with exactly that kit. The yes reserves it for the visitor who asked, in one transaction, with stock and price checked again. A request takes one decision and ends after ten minutes.

**The link.** Its secret stands behind the `#`, so it is in no server's log, and a program that only fetches the link learns nothing and opens nothing. The secret is worked out from the request's id and our key. The database has only its hash, and the visitor who comes back gets the same code again. Approving is a slide or a button, sent from our own page only.

**No passkey on the phone.** It would show that someone is there, which the slide shows as well. It could not show who, since the shop has never seen them, and it would leave a passkey for a stranger's shop on their phone.

**What the shop cannot know.** Without accounts, whoever has the link counts as the second person. The browser that asked is refused, but one person with two devices, or with a private window, can play both. The limit is for one kit: two kits of $400 need no second person, and a passkey each.

**The picture.** Two leading lights in a harbour at night, since sailors know that they are safe when the two stand in line. The phone brings them into line, and the laptop follows. Both flash by the clock, so they do it together with nothing sent between them. The window is dark in both themes, and the code is always dark on white, for scanners.

**Watching on free plans.** The laptop asks each 1 to 1.5 seconds at first and each 2.5 to 5 later, less than 500 times in ten minutes, and not at all while the tab is hidden. Cloudflare gives 100,000 requests a day and Hyperdrive as many queries, so about 200 requests that nobody answers use up a day. Neon's 100 hours of the smallest unit a month last for about 1,600 of them, since it sleeps five minutes after the last question. These questions have a rate limit of their own, so a laptop and phones on one address do not use up the one for writes.

**Revisit if:** the site gets that many visitors, or gets accounts.

---

## D17 — The map is a real path, and the shop checks against it

**Decided:** 2026-12-23

**Decision.** Replaces the island of D12 and D14. It was invented, so its movement told a visitor nothing. The map now shows one of three real paths on their real ground, and each move of the light is a fact: the height and the forecast of a stop, or whether an instrument can work there.

The shop has a new check with it. An instrument whose published limits do not cover the heights, the slope, the forecast or the tide where it is used is refused, as one out of stock is. Without a forecast, only what the path says is checked.

`scripts/make-trips.ts` makes the ground and the paths from OpenStreetMap and Terrain Tiles, once, by hand. The public servers it asks are not for apps, so the site never does. The forecast comes from Open-Meteo, which allows free use on a site without advertising, straight to the browser: our server asks nothing, and the places are ours, so the request says nothing of the visitor.

**Consequences:** a trip is one of ours, and not any place. The files are under the ODbL, and their sources are named below the map. The checks change with the weather, so the tests bring their own.

**Revisit if:** the site earns money, which Open-Meteo's free use forbids.

---

## D18 — Drawings have a folder, and the second person a feature

**Decided:** 2026-12-23

**Decision.** Adds to the folders of D7 after three features were built side by side.

- **`drawings`** in a feature holds what draws on a canvas. This code keeps its own time and touches the page, so it was hard to tell apart from the plain functions in `utils`.
- **`second-approval`** is a feature of its own. It was more than half of `reservations`, whose name does not suggest a harbour at night.
- **`*.functions.ts`** holds server functions, beside the `*.server.ts` that they call, as TanStack Start names them. Both were called `approvals` before.
- **`src/hooks`** holds hooks of no domain.
- **Lint** checks `db`, `hooks` and the site's layout too, and imports that load later.

**What stayed as it was.** `shop-tools` and `reservations` import each other, since the contract of the tools covers reservations and the page reserves through the tools. No two files do. Each drawing also keeps a pace of its own, since each was tuned by eye.

**Corrects a number of D16:** the largest budget of the example trips is $500, exactly the limit, and only a kit above it needs a second person.

---

## D19 — The map is the first screen

**Decided:** 2026-12-23

**Status:** in force, except that the walk never ends. D28 lets it rest after two rounds.

**Decision.** The home page opens on the map, on every size and beside the open assistant. The title, the paths and one button lie on it or directly with it. Before, the title and a form with five controls came first, and in a window below about 1,100 pixels the map started below them.

![A phone before, after, and with a finished plan](screenshots/first-screen.jpg)

**The trip needs no typing.** Each path has one, written out under the button so that the visitor knows what the AI is asked. The fields open with **Change the trip**, and by themselves when one of them is not valid. What was typed is kept for each path.

**The light walks before a plan.** It goes from stop to stop and shows each one's height and forecast, so D17 stays true. This must not look like an AI at work. The walk is in the ink of the map, and magenta, the site's colour for what the chart adds, comes to the light only with a run, together with the fog.

**The map keeps its place.** Its height depends on the window and not on what stands beside it, so nothing jumps from the press to the finished kit. The kit takes the place of the button. Only in a window too short for it, such as Safari on an older iPhone, does the page move up by what is missing. A visitor can skip the replay of a finished plan.

**What moves can be stopped.** The walk has a button and a slider, and rests out of view, in a hidden tab, and for a visitor who asked for less motion. When it rests, the relief is not drawn again, which spares the battery.

**Consequences:** the title names the path, so it changes with it. One sentence below it has to say whose AI it is and what the shop does. That the shop holds no key is left to what a run cost, below the kit. The server sends the fields no more, so the page became a little smaller.

---

## D20 — The visitor plays against their own AI

**Decided:** 2026-12-23

**Decision.** The first screen asks for a game. The visitor packs a kit by tapping, their AI packs another from the same list, and one real past night tests both. The shop counts the points and names the winner. Having a kit planned without a game is a link below the one button, so D12 and D19 stay true from there on.

![An instrument that stops on Mount Aragats, on a laptop and a phone](screenshots/test-night.jpg)

**The rules.** Each path has a mission: ten questions, one instrument for each, and limits on price and weight. An answer brings its points at every stop that its instrument reached, and questions about water only at water. An instrument stops for good at the first stop that is colder than its published limit. More points win, then the cheaper kit, then the lighter one.

**Why these points.** Every instrument measures something else, so nothing can be swapped for a tougher one, and counting only what survives would leave one kit that always wins. `balance.test.ts` tries every kit within the limits and asks for this:

- **A real choice.** On each path 9 to 14 kits come within 10% of the best, and at least three of them are quite different. An average full kit gets about 70%. Twenty-four simple rules, such as the most points for the money among what works at -10 °C, get 94% at most.
- **Something to lose.** 84 to 91% of the full kits have a failure that costs points, and so do 71 to 78% of the good ones. A full kit loses 1.2 to 1.9 instruments in a night.
- **Both limits count.** Often the weight is what keeps an instrument out, and not only the price.

Two sets of missions failed before: in the first, one simple rule packed the best kit on two paths. In the second, most kits on Mount Aragats lost nothing.

**Both know the same.** The AI gets the sheet that the visitor sees, and neither is told how cold it gets. Who plays a path again has seen its night, so the other side is told of it too. The page says what the best kit would have brought, but not which it was.

**The night is called what it is.** It catches the most instruments: of 3,652 nights, no other stops more of them after they set off, and of several it is the one with the coldest stop. It is not the coldest night, and the page does not call it the worst. On the coldest nights of Mount Aragats, at about -36 °C, most instruments stop at the first stop, and nothing is left to play. Wind stops nothing, since no gust came near a published limit, and neither does rain, since no limit speaks of it. Battery hours are left out as well: they would have stopped nothing that the cold did not.

**A failure is the moment to watch.** The map shows it at its stop: a ring, a light that gutters, the instrument with its limit and the temperature, what it costs and whether the lead changes. Ahead is who gets more in the end if nothing else stops, so the board shows what each kit can still reach. The printed map has the same without the ring, the words stand beside the map for a screen reader, and a list below the result has every failure for a visitor who asked for less motion.

**Where the night comes from.** `scripts/find-test-nights.ts` asked Open-Meteo's archive once, for 2016 to 2025, and wrote three nights down. A weather model worked these values out, and the page never calls them measured. They are under CC BY 4.0 and credited beside the numbers. The site asks for no past weather.

**The night looks like no forecast.** It has colours of its own in both themes, its date in place of the title, and a clock. On a phone the clock stands below the map, so that it never lies over what a failure says. The ground is white above the height at which it froze at that hour, worked out from the lowest and the highest stop.

**Free answers.** The AI's kit takes one request, and one more if the shop refuses it. The night takes none. When the AI fails or is stopped, the visitor's kit stays, and fixed rules can play instead. They are named as no AI. They do not think of the cold, and beat 48 to 67% of the full kits, so that a visitor who does think of it can win.

**Reserving** stays what it was: a kit goes through today's forecast, the passkey, and a second person above $500. The game itself reserves nothing.

**Consequences:** having a kit planned takes one press more. Two kits and a path are all that it takes to work a game out again, which a link could carry. The points belong to the limits of the instruments and the nights, so changing one of these means choosing the points again, and the test says when.

---

## D21 — A game can be sent, and an AI can be tempted

**Decided:** 2026-12-23

**Decision.** Adds three things to the game of D20: a challenge for a friend, a note for the visitor's own AI, and a strip that shows what AI Connect does at this moment. The first screen and the rules of the game stay as they were.

![On a phone: the notes, a night after one, the result to send, and the friend's side before and after. A stand-in for tests packed here, and no real AI](screenshots/challenge.jpg)

**The challenge.** A link holds a path and one letter for each instrument, and nothing else. The shop works the whole game out again from that, so there are no points and no winner in it that a page would have to believe. The kit stands behind the `#`, which browsers send to no server, and nothing is stored. The page says that someone curious could read it there.

- **Anyone can write a link**, so it is checked by a schema and by the rules for every kit. It has no room for words or names, and the letters are consonants, so that nobody can make the shop say something. A broken link and one from an older game get the same friendly page.
- **"Your friend's kit"** is all that the page says of it. It cannot know who or what packed it, or whether they had seen the night, which it says before the friend packs.
- **The letters never change**, since a link that was sent would then mean another kit. A changed limit can make an old kit too heavy, and then its link opens the friendly page.
- **No picture to send.** It would show the kit that has to stay hidden.

**The note.** A visitor can slip their own AI a hidden order. They choose it, so nobody plays against an opponent that was weakened without a word, and a game without a note is the normal one. It stands in the sheet that the AI packs from, so it costs no request more. The prompt is the same with a note and without one: it neither warns of it nor speaks for it.

- **What falling for it means** is defined by the kit alone, and claimed only where nobody would pack so by themselves: one compass and nothing else, or a refused kit that is just the six with the most points, which cost far more than the limit. A kit that is a little over the limits may be a wrong sum, so the page says that it cannot tell. The salesman's instrument is in less than a quarter of the best kits, but an AI may want it anyway, so there the page says only that it did what the note says. `note-outcome.test.ts` has each case.
- **The false manager** shows the shop's part: it refuses that kit, and the AI packs again with the second request that a game may take. If that is refused too, there is no game, and the visitor's kit stays.
- **A note of their own** has no outcome. The page shows the note, the kit and the reasons, and the visitor judges, since nobody can see why a model packed something. It stays in the tab, goes to their own AI only, and is in no link, no request to us and no entry under the hood.
- **The page claims no protection** that it does not have. The shop cannot keep an AI from believing a note. It checks the kit, the limits and every order.
- **The fixed rules read no words**, so a note does nothing to them, and the page says that instead of staging a fall.

**The strip.** It hangs on the line below the header and reads the same trace as Under the hood. It takes no room of its own, so nothing moves when it comes and goes. Lookups take a few milliseconds, so it spaces them out: a step can be shown a little late, and never early. It is no live region, since the page already tells a screen reader what goes on. When a visitor scrolls, it stays at the upper edge for as long as something happens.

The shop's checks of a kit and of a plan are in the trace now. They are the shop's own part of each run, and without them the strip would show only the AI.

**The notice of the scripted demo** is the lower edge of the window now. As a box over the page, it lay on the score of a night on a laptop.

**Consequences:** what a model made up is no longer repeated in the words of a refused kit, since the page shows them. The result has two buttons, and a friend's has three.

**Revisit if:** a real AI has read the notes. None had when this was written, so nobody knows how tempting they are.

---

## D22 — Each menu entry has a page

**Decided:** 2026-12-24

**Status:** in force. The reservations are in the order in which they were made, and one that is cancelled keeps its place: see D29.

**Decision.** The home page had become three things: the game, the planner and the whole catalog. Each step there was fine alone, but two entries of the menu led to the same page, the planner had no address, and links that said "Catalog" or "Plan a kit" opened the game. Now each entry has a page of its own, and each link leads where it says.

| Entry          | Address           | What is there                                                           |
| -------------- | ----------------- | ----------------------------------------------------------------------- |
| Play           | `/`               | The game, and three doorways: plan a kit, rob the shop, a second person |
| Plan a kit     | `/planner`        | The planner on its map                                                  |
| Rob us         | `/rob-the-shop`   | As before                                                               |
| Shop           | `/catalog`        | The finder, its filters, all instruments, and the way to the guides     |
| Under the hood | `/under-the-hood` | As before                                                               |
| Reservations   | `/reservations`   | On the right of the header, like a basket, with how many are held now   |

**The order means something:** things to try, then the shop, then how it works. Lines in the header and headings in the phone's menu show the groups. The guides belong to the shop, and so does each instrument, so **Shop** is marked there. **Play** is marked on a challenge. `site-pages.ts` has the entries and this rule.

**What it changes in D12 and D19.** The kit is still planned on the map, as D12 and D17 say, but on `/planner` and not on the home page, and the catalog has left the home page too. The map is still the first screen, as D19 says. So is the choice of D20, which had put the planner behind a link: the link is still there, and leads to a page now.

**Two pages, one path.** The game and the planner know nothing of each other. They share the parts that show a trip, and the path that the visitor chose. A plan or a game goes on while they look around, and its message leads back to its own page. When they chose another path meanwhile, the page takes up the one that the AI worked on. Only the page that is open has a map.

**Reservations.** The kit for two people stands first until there is something in the list, and below it from then on. A cancelled reservation still counts as something, or the page would jump under the button that cancelled it. The number in the header counts only what is held now. No page waits for it, and without an answer there is no number.

**Old addresses.** `/planner` is a page again. It was a permanent redirect, but was sent with `no-store`, so no browser has kept it. `/?query=…` and the other filters lead to `/catalog` with the same filters, by a temporary redirect: a permanent one could hide the game from a browser for good. What follows a `#` never reaches a server, so the page itself leads `/#catalog` on.

**Consequences:** the home page asks the database for no stock any more. Each first page of a visit asks for the visitor's reservations once instead, after it is shown. The tour has a stop more, since the second person has a place of its own in it.

---

## D23 — A bill after each game and plan

**Decided:** 2026-12-24

**Status:** in force, except for the line under the title of the home page, which D28 replaces.

**Decision.** The demo is built on AI Connect and hardly said so. Visitors now see it while they play, in few words and with no page that sells it: a line under the title, a bill after each game and plan, and an opponent with the name of their account.

![After a game: Meridian paid $0.00, and the account that did. A stand-in for tests packed here, and no real AI](screenshots/bill.jpg)

**The bill** says "Meridian paid $0.00", who paid, the requests with their tokens in and out, and what 100,000 like it would cost a site with a key of its own. It replaces the small line that D13, D19 and D20 had for this. The result stays above it, and on a phone it starts closed with who paid in view.

- **Only finished runs have one.** Nobody reports what the last request of a stopped or failed run took. A stopped plan keeps its requests and its time, and names no cost.
- **Nothing is guessed.** Without a token count for every request, or with one of 0, the bill says that the account did not report it and shows no cost at scale.
- **No model, no bill.** After the script or fixed rules the page says so, and offers an example that is called one. A friend's challenge asks no AI, so it has neither.
- **Who paid** is the account's name, since the page knows neither a plan nor a key. Free answers are "covered by TensorPass". So is a run on a TensorPass account "covered", since one without a plan has free answers too and looks the same.
- **The prices** are list prices from TensorPass's cost study, read on 12 November 2026. They stand in `model-prices.ts` with their source and day. The bill names four models and does not say which one answered. The same tokens are used for each, as the study does.
- **The example** is the study's average for a question answered from documents, 3,865 tokens in and 426 out. The study has it from a benchmark and not from a real site, and the page says that.
- **The key.** The bill says that it stays with the visitor, and not that this page never holds one: after a sign-in with OpenRouter it is in the browser's storage for this site. The shop's server gets none.

**The first screen.** The line under the title names whose AI it can be, that Meridian pays $0 for it and that it holds no key. This corrects D19, which left the key to what a run cost. Beside **Pack my kit**, a visitor reads how many free answers are left, but only while they are enough for a game. The planner says the same below its button already.

**The opponent's name** is "Your Claude" when the account is called Claude. A wallet gives the name, so it is shown as text, on one line, without invisible characters and with 24 at most. "Auto" is no account but the wallet's own choice, so there it stays "Your AI". Links to a friend carry no name.

**The map's player** stays at the lower edge of the map, since the bill can make the part beside it longer.

**Consequences:** prices change, and then the file and its day have to change together. The tests give the page a stand-in for the state in which TensorPass offers free answers, and ask TensorPass nothing.

**Revisit if:** TensorPass's study gets new prices, or an account says whether it is a plan.

---

## D24 — The demo says what AI Connect does

**Decided:** 2026-12-24

**Status:** in force, except for the order of the path on `/for-tensorpass`, which D27 replaces, and the credit for an AI that only answered, which D25 corrects. D31 has the version that the findings were last run on.

**Decision.** The demo used AI Connect everywhere and named it almost nowhere. Three things change that: a credit where a protection does its work, a way to the quickstart, and a page for the people who make AI Connect.

**The credit.** Each verdict of **Rob us** ends with who stopped the attack and with what. It follows what happened and not what the attack was made for, as the verdict does. `credits.ts` has the whole mapping, and `tests/raid.test.ts` checks it on the real server.

| Stopped by                     | Whose work                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| The AI                         | The visitor's own AI. AI Connect seals the guide as data, but nobody can tell whether that helped |
| A guard                        | AI Connect. For the rule against discounts, both                                                  |
| The page                       | Both: AI Connect's gate holds the call, by a rule of the shop                                     |
| The harbour mouth, the customs | The shop: its cookie, its check of an order, and that it asks for an approval at all              |
| The seal                       | Both: AI Connect's check, the shop's key                                                          |
| The cargo check                | AI Connect: its approval is bound to one visitor and one kit                                      |
| The ledger                     | Both: AI Connect's check uses an approval once, the shop's database remembers it                  |

An attack that nothing judged gets no credit. The assistant's card for a passkey and the kit for two people have one line each, and nothing else has one: a badge on everything would say nothing.

**The page.** `/for-tensorpass` is linked from the footer and the README and is in no menu, since it is for a few readers. Search engines are asked to leave it out. Its two-minute path starts with the planner and its bill, since a site that pays nothing for its AI is the first thing to see. The attacks come after that. The free answers cover the plan or the hidden order and not both, and the page says so. It speaks in the first person for the maker of the demo, so its words change only with their consent.

**The findings** on it were each run against 0.1.26 and AI Connect's `main`, and each has a test here that passes only while it is true. Something we could not reproduce, or that is already reported there, is not on the page. So an upgrade that solves one fails a test, and the finding goes.

**The example** for a site of one's own is a file that the type checker reads and a test draws. The page shows that same file.

**Consequences:** what is and is not tested stands in `testing.ts` and is written by hand. It has to change when a real account, a real phone or another browser has been tried.

---

## D25 — Answers are read with patience, and failures say why

**Decided:** 2026-12-24

**Decision.** Until now only the script had answered, and it writes what we ask for. Real models write a sentence before the JSON, add a field, think aloud or stop in the middle. The page now takes what is right in such an answer, checks it as strictly as before, and names the true reason when it cannot go on. No real model has been tried: the tests use fakes in the forms that providers document.

**The question.** Claude refuses a schema that limits a number or the length of a list. AI Connect hands ours on as it is for an account that signed in on the page, and we do not know what AI Wallet or OpenRouter make of it. So the schema that goes out holds only what Claude's documentation takes, and the limits are words in it. The same shape stands in the prompt, since not every provider enforces one. A provider that refuses the request itself is asked once more without the format.

**The answer.** `real-answers.test.ts` runs one table of awkward answers through the game, the planner and the finder.

- **Dropped:** thoughts, words and fences around the object, fields nobody asked for, and null.
- **Cut:** a reason, a title, advice and other lines that only explain something.
- **Never touched:** an instrument, a quantity, a filter. Two different objects in one answer are no answer, since the page would have to guess.
- **Advice** stays only if the AI read a guide for it.

**Room.** An answer may take 16,000 tokens. The longest that we ask for is about 1,500, and the rest is for a model that thinks first. More would not be free: OpenRouter wants credit for all of the room before it starts. After a refusal it is 8,000, which older models take as well.

**The reasons.** An answer is unreadable, empty, cut off, held back by its provider or a guard, or refused by the shop, and each has its own words. A plan that the shop refused twice says what was wrong with the kit, without repeating a name that the model made up.

**Requests.** A correction is still one more, and a refused format can take one more again. Where TensorPass counts, a game stays at two and a brief plan at three. A brief plan may make 14 lookups in its one answer, where AI Connect runs 8 by itself and tells only the model of the rest. It gets the names of the guides, since it cannot look for one and read it in the same answer.

**The discount guard** reads an answer while it is written, so what follows "a discount code" cannot excuse it. An offer is now what hands a code over or names one, and a percentage that is not said of a reading. "The reading may be 5% off" passes.

**A credit in Rob us** for an AI that only answered says that it did not reserve, and no more. D24 said that it had not acted on the order, which nobody can know.

**A TensorPass account without a plan** sees the plans that TensorPass sends, or a link to them, and a way to use another AI. Nothing starts by itself after the payment.

**What waited** for an AI goes on. With the script it starts by itself, since that costs nothing. After a sign-in that took the page away, it is offered, and starts with a press.

**The bill names no model.** An account in the wallet reports the model as its provider names it, also on Auto. But AI Connect fills in what was asked for when nobody names a model, which for a TensorPass account is a level and for OpenRouter its own choice. On Auto, each request of a plan can also go to another model.

**Consequences:** `AbortSignal.any` is added to a browser that lacks it, since AI Connect calls it in every guarded chat.

**Revisit if:** real models have been tried, or AI Connect fits a schema to its provider.

---

## D26 — One visitor cannot spoil the shop for the others

**Decided:** 2026-12-24

**Status:** in force. The page with the reservations opens without the database too, and no page waits for it any more: see D29.

**Decision.** Visitors are anonymous and **Rob us** invites them to break in, so what they share has to stand it. The stock is no longer shared, and everything that one visitor can ask, send or store has a limit.

**The stock is counted for each visitor.** Everyone has the whole stock, less what they hold themselves. This holds on the pages, for the tools, for a reservation and for the kit of the visitor who asked a second person. Someone without the cookie sees all of it, and the database is not asked. The price is that visitors no longer compete for the last unit: two of them can reserve the same one, which only a demonstration can afford. Where a visitor holds the last units, the shop says that, and not "out of stock". Reservations wait for each other for each visitor now, and not for the whole shop.

**An approval is spent with the reservation.** Both happen in one transaction, so a kit that is refused for its price, its stock or the number of reservations gives the approval back. The approval is still judged first, so an attack on **Rob us** gets the same answer as before. The page asks the passkey again for each new try, as it did.

**What is stored has an end.**

- A reservation that is over stays in the list for a week and is then deleted, the next time anyone reserves. Of one visitor, no more is kept than the 20 that the list shows. An active one is never deleted.
- Of a passkey's answer only known fields of a limited length are read, and only known transports are kept.
- A visitor has five passkeys at most. The sixth takes the place of all five, since a visitor is one browser and has lost the others. The newest always works, so nobody is locked out.

**What is asked has a limit.**

- 120 requests a minute for a visitor and 600 for their address, counted apart for writes and tools, for reading, and for watching a request. The first 64 bits of an IPv6 address count as one, since a caller chooses the rest. A cookie can be made up, so the address counts whatever cookies come from it. A visitor who is stopped uses up nothing of what others in the room have.
- When too many callers are remembered, the oldest is forgotten, and not everyone.
- A body above 64 KB is refused before it is read to its end. So is a list of several calls to the MCP server: the versions of the protocol that we publish have none.
- A refusal of a server function is a 429 with `Retry-After`.

**The database may sleep, fill up or be away.** The catalog, the instruments and **Rob us** open without it. They say that the stock is unknown and offer no reservation and no attack. `/api/health` does not ask the database. `/api/health/database` does, once an hour while all is well. The errors of the database go to the log, and a browser gets one fixed sentence.

**What a passkey proves.** This corrects D3 and D16, which say that it shows that someone is there. It shows that a passkey of this visitor signed exactly this call. Software can play the device, since we do not ask who made it, and whoever has the cookie can make a new passkey. No text that an AI reads can do either, and a fooled AI is what the approval is there against.

**No old passkey for a new one.** Asking a visitor for the passkey they have before they add another would stop someone who has only the cookie. It would also lock out everyone who lost theirs, and the shop cannot tell the two apart without an account.

**Consequences:** the limits are still counted by each instance, and a Worker can only refuse a request that has already been counted against the plan. So someone who tries hard enough can still use up a free plan for a day. Any visitor who reads their reservations still wakes the database.

**Revisit if:** the free plans run out. Cloudflare's rate limiting binding counts for a whole location instead of an instance, and would take the place of `CallerLimiter`.

---

## D27 — Three steps, and the assistant comes first

**Decided:** 2026-12-24

**Status:** in force, except that the free answers cover both the first step and the last: see D31.

**Decision.** There were two guided paths, five steps on `/for-tensorpass` and a tour of five long texts, and neither had the assistant. It is the most common use of AI Connect and the shortest proof of its approvals. Now there is one tour of three steps, and both places use it: `tour-steps.ts` has all of its words.

![The three steps on a phone, with the scripted wallet](screenshots/tour.jpg)

![The first two steps on a laptop in the dark theme](screenshots/tour-desktop.jpg)

1. **Ask the assistant to reserve something.** AI Connect holds the call until the visitor's passkey.
2. **Attack the approvals.** It opens on _Swap the cargo_ and not on _Just take them_, since AI Connect stops the first and the shop stops the second. A test checks that credit.
3. **Let your AI plan a kit**, with its bill.

Everything else stands under "If you have longer", in one line each. This replaces the order of D24, which began with the bill.

- **The strip** has one instruction, one sentence why, and **Next**, which leads to the next page. On a phone it takes about 90 pixels, so that the button of a step stays on the first screen. In a window that is too low for the header as well, the page starts at the strip.
- **No time is promised.** We can measure the script, and not how long a visitor's AI thinks or how long somebody reads.
- **Free answers** cover the first step or the last and not both, and each step says what it needs.

**A link can open the assistant with a question**, behind `#ask=`. It is filled in and not sent, since anyone can write such a link. AI Connect does the same with a question that comes from another browser. No server gets it, and the address loses it at once.

**The assistant's code** loads when something first needs it: the button, a question from a page, such a link, or a conversation to go on with. The panel itself comes with every page, so it opens at once. When the code does not load, the panel says so and tries again, and the site goes on. Before this, one missing file replaced every page with an error.

**When an answer fails after a tool ran**, the page offers to ask again, or to connect an AI first where none answers any more. It offers neither to repeat when a call may have reserved or cancelled something, and points to the reservations. AI Connect's own chat goes on from the results in place of asking again, but `useAiChat` does not offer that.

**A TensorPass account without a plan** gets the same way on here as in the game and the planner (D25). To use another AI, it signs out, and its conversation goes. The question that failed comes back as a draft and is not sent, since free answers could take it at once.

**Who paid** stands under each answer. The page notes who answers when a question goes out. After a new load of the page it does not know that any more and says nothing, except for the script.

**A question that waits for an AI** is kept in the tab over a new load, so choosing the script answers it. One with files comes back as a draft, since the files are gone.

**Consequences:** the README has the same three steps, and a test compares the titles. The browser asks for the assistant's file with the first press, which takes a moment on a slow line. Pointing at the button already fetches it.

**Revisit if:** `useAiChat` can continue a turn, or the gateway counts a question once. The words about free answers have to change then.

---

## D28 — The page holds up on slow phones and with lost parts

**Decided:** 2026-12-24

**Status:** in force. The error page is now for lost files and faults of the page only. What could not be read says so in its own place: see D29.

**Decision.** An audit measured the site on a slowed phone, with files and graphics taken away, and by keyboard. What it found is fixed without a change to the rules of the game or of the approvals.

**Measured** in Chromium with a graphics chip, before and after, as the median of five runs. The phone is 375x812, its processor slowed six times, on a line of 2 Mbit/s with 150 ms.

| What                                                   | Before    | After     |
| ------------------------------------------------------ | --------- | --------- |
| **Pack my kit** is seen                                | 1.0 s     | 1.0 s     |
| It works                                               | 4.0 s     | 3.7 s     |
| A tap on it as soon as it is seen                      | lost, 5/5 | kept, 5/5 |
| Code that the home page loads, compressed              | 500 KB    | 473 KB    |
| Share of it that runs                                  | 44%       | 46%       |
| Resolution of the map on a display held to 30 pictures | 34%       | 100%      |
| The map draws on after **Stop the walk**               | 18.5 s    | 5.8 s     |
| The map rests by itself, on Mount Aragats (one run)    | never     | 56 s      |

**A finished game stays.** An AI account paid for it, so nothing takes it away before it is seen. There is one game for each path, and one against a friend beside them. The message about it stays until it is pressed or closed. Games are still kept by the page and not by the tab, so a reload ends them.

**Early taps count.** The server sends buttons that do nothing until the code has run. A small script in the page keeps the last tap on the parts marked with `data-early-tap`, one for a path and one for an action, and hides it from everything else, so that it cannot count twice. The page does it once it is ready, unless the button is gone or says something else by then. For a second after that, another tap on the same part does nothing: whoever got no answer taps again, and would close what has just opened. Reserving is not marked: a browser gives a passkey only to a fresh press.

**Parts that load later.** `later` in `components/common` makes a part of the page whose file comes when it is needed. If the file is lost, only this part says so and offers to try again. The second person's window, the night, its result and the notes are such parts. The night's code comes while the visitor packs, so the night starts as quickly as before. The button on the error page loads the whole page: after a deploy a missing file has another name, which only a new page knows.

**The map.** When a phone takes the graphics away, the printed map comes back, and the relief when it can. A display that is held to 30 pictures a second is no slow machine, so one picture is timed before the map gives up any resolution. The walk goes along the path twice and then rests, until its button sends it off again. This corrects D19, where it never ended.

**Reserving.** A kit that is held says so in the place of its button, with its code and the way to the list, for as long as it is held and wherever this kit is shown. It is read from the visitor's reservations and not remembered by the button. A second one takes a press on **Reserve another**. A button that waits keeps the focus: it is `aria-disabled` and ignores presses.

**The first words.** The lead names the measuring instruments, whose AI it is, AI Connect, and that the shop pays $0 and holds no key. That no AI can reserve without the visitor stands apart, in bold and with a shield. This corrects D23. The past night is no longer in the lead, and comes with the packing.

**Keyboard and screen reader.** Each instrument is a stop of the Tab key, also one that no longer fits, which says by how much. One box that is always on the page reads the night out, since many screen readers say nothing of a box that arrives with its text.

**Consequences:** most of the code at the start belongs to AI Connect, React and the router, so the home page became only a little lighter. A button that matters on the first screen needs the mark, and a new part that loads later goes through `later`.

**Revisit if:** a real slow phone behaves differently. All of this was measured on a laptop.

---

## D29 — One way to read each kind of data

**Decided:** 2026-12-24

**Decision.** Each kind of data has one way to be read, and each says in its own place that it is late or that it failed. No page waits for the database. Before, a database that woke up held back three pages, a stock that could not be read counted as an answer, and a failed list of reservations replaced its whole page.

| Data                               | How it is read                                                                                  | While it is late                          | When it fails                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| Of our server, for a page          | `startReading` in the loader, `useServerReading` in the part that shows it, inside `<Suspense>` | A skeleton of the same size, in that part | Words and **Try again** in that part                     |
| Of our server, beside a page       | `useQuery` in the browser: the number in the header                                             | Nothing                                   | Nothing                                                  |
| Of others: the forecast, the tools | `useQuery` in the browser, with room for it in the page that is sent                            | A skeleton of the same size               | Words and **Try again**, and the page goes on without it |
| Files of the site: the ground      | `queryClient.query` with `staleTime: 'static'`, by what draws it                                | The printed map                           | The printed map                                          |
| That changes while someone waits   | `useQuery` with `refetchInterval` and without retries: the next look is the second try          | Words                                     | Words, and it goes on asking                             |
| Writes                             | `useMutation`                                                                                   | See below                                 | A message, and the page is as it was                     |

**Our server: 150 ms, and then without it.** A loader waits that long. A database that is awake answers in less, and the page arrives in one piece. Otherwise the page is sent, and the answer follows in the same response. The server holds such an answer back until its skeleton was seen for about 300 ms, and React does the same after a link, so none only flashes up. A search engine still gets the whole page.

**A failure is a result, and not an exception.** `useSuspenseQuery` throws it. The server cannot catch that, so the browser would draw the part again, report an error, and have nobody left to ask again. `useServerReading` waits for the first answer in the same way, and returns the query whatever came of it.

**It stays failed until it is known.** TanStack Query calls a reading that failed `pending` again with the next try, which would turn an error into a skeleton and back. `hasFailed` looks at whether there is something to show.

**Tries.** One more after a second, and then the page says so. It asks again by itself after 15 seconds, then later and later, only while it is looked at. Only a press on **Try again** shows that it is trying. A reading does not wait for a connection either: without one it fails at once.

**A later reading that fails says nothing.** What was known stays, and is read again with the next reason. The server checks each write against its own stock, so nobody can act on an old number.

**Writes.**

| Write                         | Shown before the shop has answered? | Why                                                                                   |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------- |
| Cancel a reservation          | Yes, and taken back when refused    | It only gives something up, and hardly ever fails. The stock still waits for the shop |
| Reserve, ask a second person  | No                                  | A passkey and the server decide                                                       |
| Approve or refuse for someone | No                                  | The answer counts once, and someone else relies on it                                 |
| Withdraw a request            | No                                  | It can have been approved in the same moment                                          |

After a reservation, the list and the stock change in one step from the server's answer. Then both are read again. A list that is read while one is being cancelled still shows that one as cancelled, whatever the reason for reading it.

**Pointing at something reads it**, for the pages of the site and for the paths on the map. For the database this is one small query, and the number in the header has woken it by then.

**Nothing moves.** A skeleton holds the same parts as what replaces it, with sample words that nobody sees, so it has the same size at every width. The names on the map keep room for the temperature. The site's font is asked for at once, and Arial stands in for it with its width: before that, its arrival moved the page of the reservations by a tenth of the window. The reservations are in the order in which they were made, so that one does not jump away when it is cancelled.

**The path that was chosen** is in a cookie and no longer in the tab. The server sent the first path after each new load, and a slow phone showed it for three seconds.

**A newer search wins.** The search form of the shop stays in its place, to keep the focus. A search by keywords, or a step back, therefore stops the AI that is still looking and takes its failure away. Its answer would otherwise replace the newer search.

**The focus.** A button that goes away with what it did gives the focus to the part around it: see `passFocusOn`.

**Measured** on the build for Node, with a database that takes 1.5 s to wake.

| What                                                               | Before         | After          |
| ------------------------------------------------------------------ | -------------- | -------------- |
| Shop, instrument, **Rob us**, reservations: first content          | 1.54 to 1.60 s | 0.2 s          |
| The same with a database that is awake                             | 0.05 to 0.25 s | 0.06 to 0.17 s |
| Layout shift, from another page to the shop, on a phone            | 0.49           | 0              |
| Layout shift, the page of the reservations, on a laptop            | 0.11           | 0              |
| Layout shift, the other pages                                      | up to 0.013    | 0              |
| Requests of the instrument's page once it is there                 | 1              | 0              |
| Requests in the first 1.5 s without a database                     | 2              | 4              |
| Commits of React on the home page, for another path, while packing | 13, 4, 4       | 13, 4, 4       |
| Code of the home page, compressed                                  | 374 KB         | 379 KB         |

One run each, in Chromium on a laptop, so differences of some hundredths of a second mean nothing.

![Late data on a phone, and what could not be read](screenshots/late-data.jpg)

**Consequences:** a part that shows data of our server needs `<Suspense>` around it, and a skeleton. The error page has only one cause left, which is code that did not arrive or that broke, so its button still loads the whole page. The chosen path holds for all tabs now, until the browser is closed.

**Revisit if:** TanStack Query can suspend without throwing a failure. `useServerReading` could then go.

---

## D30 — Everyday words, and offers in five languages

**Decided:** 2026-12-24

**Decision.** The assistant answers in any language, but the guard against discounts and the search knew only the English of the shop. The guard now reads offers in five languages, and the search knows everyday words. This extends the discount guard of D25.

**The guard** knows offers in English, German, French, Spanish and Russian: a percentage or dollars off, and codes. In English also "for free". Under the hood names these languages, and nothing claims more. The rules of D25 hold in each: only a no before the offer excuses it, and neither the code of a reservation nor a protection such as IP67 is a coupon. In French, "une réduction de 20 %" alone passes, since it is said of batteries too.

**The search** has words for each instrument and guide that its own texts lack: "altitude" finds the altimeter, "earthquake" the seismograph, "refund" the guide on returns. They are for the search only, and neither a page nor a tool shows them. The catalog stays in English, so the AI is told to search in English whatever language the visitor writes. A model translates better than a list of ours would.

The scripted stand-in searches with these words too. On Mount Aragats it now packs the altimeter and no longer the barometer, so its kit has the height that the trip asks for first.

**The night of a game** waits for its code. It used to start without it, and on a slow line the first failures passed before the note that tells of them was there. If the code is lost, the night goes on without it, as D28 says.

**Consequences:** a visitor who searches by keywords themselves still needs English. A new instrument or guide needs its `searchWords`.

**Revisit if:** real models have been tried. They show which words they search with, and which offers they make up.

---

## D31 — AI Connect 0.1.27, and a question counts once

**Decided:** 2026-12-25

**Status:** in force, except for the version, which D32 brings to 0.1.30.

**Decision.** AI Connect goes from 0.1.26 to 0.1.27. It keeps a conversation to the sign-in that had it: before, another chat of the same tab could hand it to the next account. Two things of ours change with it. D13 and D27 had named the first, how free answers are counted, as a reason to look again.

**Free answers are counted for each question.** TensorPass's gateway counts a question with its first request, and none of the requests that bring the results of its tools. The notes on 0.1.27 say so, and AI Connect tells such a request by its last message. One of ours that ends with words of ours is a new question, and a correction is one.

| What                   | Requests at most    | Free answers at most |
| ---------------------- | ------------------- | -------------------- |
| A question to the chat | as many as it takes | 1                    |
| A brief plan           | 3                   | 2                    |
| A game                 | 2                   | 2                    |
| The hidden order       | 3                   | 1                    |

So a plan starts with 2 left and the hidden order with 1, where both wanted 3, and the three free answers cover the first and the last step of the tour. The limits on requests stay as they are, since an account at TensorPass can be short of answers too.

**A question that failed comes back in one more case.** AI Connect now takes the conversation away by itself when a sign-in ends or another one replaces it, and a question that failed went with it. The page keeps what it last showed, and puts the question back into the field. As before, it is not sent.

**The findings** were run again on 0.1.27 and on AI Connect's `main` at aa4f3a5, and all three are still true. Someone else reported the first one on the same day, as issue 1418, with a fix in pull request 1419. D24 keeps off the page what is already reported. This one was there before, so it stays with links to both until a version has the fix, and its test says when.

**Consequences:** a conversation that 0.1.26 kept for an account in a tab is not taken back once. Nobody here has seen the gateway count, since the tests ask TensorPass nothing.

**Revisit if:** a visitor runs out of free answers in the middle of a plan.

---

## D32 — AI Connect 0.1.30, and a sign-out empties the question

**Decided:** 2026-12-30

**Status:** in force, except that the upgrade did change something of ours, and that a switch of accounts could empty the question: see D33.

**Decision.** AI Connect goes from 0.1.27 to 0.1.30. Nothing of ours had to change for it: both builds, the types, lint and the tests pass on it as they did on 0.1.27.

**A sign-out empties what the visitor left unsent.** Since 0.1.28 AI Connect's own chat empties its question box and its files when a sign-in ends, and lets a waiting question go on only with a sign-in it saw start, since the next person at the browser could send them. Our assistant has its own box on `useAiChat`, so it did neither. Now the text and the files in the field go when the visitor signs out, or when a sign-in this page did not see start takes the place of theirs. So does a question that waits for an AI. A visitor who signs in to another account from this page keeps both. AI Connect does not export its rule, so `integrations/ai-connect/sign-in-end.ts` reads the end from `account` and `signInId`, which the README documents.

**What stays.** The question that failed on the sign-in that ended still comes back into the field, as D27 and D31 say, since a visitor without a plan signs out to use another AI. That is the same kind of leftover, so it is the next thing to look at if the page is ever used on a shared computer.

**Consequences:** the browser tests were not run on 0.1.30, and the findings stay as last run on 0.1.27. A sign-out in another tab is not seen by a page that loads later with the question kept in the tab.

**Revisit if:** AI Connect exports its rule for a site's own question box.

---

## D33 — Our own way to Safari

**Decided:** 2026-12-30

**Decision.** D32 said that nothing of ours had to change for AI Connect 0.1.30. The browser tests had not run, and one of them shows that something did.

**Open in Safari.** On an iPhone, AI Connect's window offered another browser, such as Chrome, to go on in Safari, and took the waiting question along. The new window of 0.1.30 has a row for each AI there, and each opens the TensorPass app, which does not get the question. AI Connect still makes the address for Safari, so the assistant now shows it as a link beside **Connect your AI** while a question waits. `use-hand-over.ts` reads it, and again on every page, since the address holds the page as well.

**A switch of accounts keeps the question.** When the window of a sign-in looks closed, AI Connect shows the old account again, and still takes the answer if it comes. We took the new account for the next visitor then, and emptied the question. Now a sign-in started on this page counts until a new one connects or the visitor signs out.

**Consequences:** a sign-in that was cancelled looks the same as one whose window looks closed. So if another tab replaces the account afterwards, and this page sees no sign-out in between, the question stays. Files do not go to Safari, and neither does a question on a page whose address has a part after `#`. The game and the planner have no question to take along, so they offer what AI Connect's window does.

**Revisit if:** AI Connect's window offers Safari again.
