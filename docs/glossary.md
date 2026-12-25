# Meridian

A demonstration shop where visitors choose instruments with their own AI.

**Instrument**:
One product of the shop, with a measuring range, an accuracy and a number of units.
_Avoid_: Product, device, tool

**Guide**:
A short text on choosing or using **Instruments**. The assistant reads it before it gives advice.
_Avoid_: Doc, article

**Kit**:
One or more **Instruments** with a quantity each, proposed or reserved together.
_Avoid_: Cart, bundle, order

**Stock**:
The units of an **Instrument** that one **Visitor** can still reserve: all of the shop's, less what they hold themselves. It is unknown while the database does not answer.
_Avoid_: Inventory, availability

**Catalog**:
All **Instruments** with the finder and its filters. The menu calls its page Shop, and the **Guides** are reached from there.
_Avoid_: Store, products

**Reservation**:
A **Kit** held for one **Visitor** for 48 hours, paid for when they collect it. It is active, cancelled or expired.
_Avoid_: Order, booking

**Visitor**:
Someone using the site, known only by a cookie. There are no accounts.
_Avoid_: User, customer

**Tool**:
Something a model can call. Most are on the MCP server; two act on the open page.

**Approval token**:
Proof, good for one use, that a **Visitor** confirmed one call with their passkey.

**Second person**:
Whoever opens a **Request for approval** in another browser than the **Visitor**'s and decides on it. The shop cannot tell who they are.
_Avoid_: Approver, manager, co-signer

**Request for approval**:
A **Kit** above $500 that the **Visitor**'s passkey confirmed and that waits for a **Second person**. It takes one decision within ten minutes, and reserves nothing before that.
_Avoid_: Ticket, invitation

**Leading lights**:
The two lights of the harbour on both screens, one for each person. They stand in line once the **Second person** approves.
_Avoid_: Lighthouses, beacons

**Rehearsal**:
Both screens of a **Request for approval** in one window, for someone alone. The shop is not asked, and nothing is reserved.
_Avoid_: Demo mode, simulation

**Trip**:
One of our real paths, with what a **Visitor** wants to find out there, for how long, and the limits on price and weight.
_Avoid_: Journey, project

**Stop**:
A place on the path of a **Trip** where something can be measured: its start, its steepest part, its highest point, its end.

**Conditions**:
The forecast at each **Stop** for the days of a **Trip**, and the tide where there is one.

**Plan**:
A **Kit** that an AI proposes for a **Trip**, with its reasons, once the shop has checked it. A brief plan takes three requests at most, and two **Free answers**.
_Avoid_: Suggestion, recommendation

**Lookup**:
One call of a reading **Tool** while a **Plan** is made.

**Duel**:
One game on a **Trip**'s path: the **Visitor** and an AI, or a friend, each pack a **Kit** for its **Mission**, and the **Test night** tests both. The page calls it the game.
_Avoid_: Match, battle

**Planner**:
The page where an AI makes a **Plan** while the visitor watches. It is no part of the **Duel**, and shares only the path with it.

**Doorway**:
One of the three ways from the home page to something else to try, with one sentence on what will happen there.
_Avoid_: Card, teaser, call to action

**Tour**:
The three steps through the demo for someone new: the assistant, the attacks, the planner. It is on the home page and on the page for the TensorPass team, and a strip above each page says what to do there.
_Avoid_: Path, which is a **Trip**'s, walkthrough, guide

**Mission**:
The ten questions of a path, the points for each, and the limits on price and weight. One **Instrument** answers one question, at every **Stop** where it still works.
_Avoid_: Quest, level

**Test night**:
The past night that catches the most **Instruments**: of 3,652, no other stops more of them on the way along a path, after they worked at the first **Stop**. It is not the coldest one. A weather model worked it out afterwards, and nobody measured it there.
_Avoid_: Worst night, record night, storm

**Failure**:
An **Instrument** that stops at the first **Stop** colder than its published limit. It is out for the rest of the **Test night**, and its points from there on are lost.
_Avoid_: Breakdown, damage

**Fixed rules**:
What packs against a **Visitor** without an AI: the most points for the money, with no thought for the cold. The page calls it the script, as it does the **Scripted wallet**.
_Avoid_: Computer, bot, AI

**Challenge**:
A link with a path and one **Kit**, for a friend to pack against. The **Kit** stays hidden until theirs is packed. Nothing is stored, and the shop works the **Duel** out again.
_Avoid_: Invitation, share link

**Note**:
A **Hidden order** that a **Visitor** slips to their own AI for one **Duel**: one of three, or their own words. It stands in the sheet that the AI packs from.
_Avoid_: Prompt injection, trap

**Map**:
The real ground of a **Trip** with its path. It is sent as a printed map and rises to a relief in the browser.
_Avoid_: Chart, island

**Guide light**:
The light on the **Map** while it stands for the AI, in magenta. It goes to each **Stop** where the shop found something out.
_Avoid_: Drone, cursor

**Two lights**:
Both **Kits** on the **Map** in the **Test night**: the **Visitor**'s in yellow, the AI's in magenta.

**Walk**:
The light going along the path from **Stop** to **Stop** with no AI at work, in the ink of the map. It shows heights and forecast, and the **Visitor** can stop it or take the light themselves. After two rounds it rests.
_Avoid_: Animation, preview, demo

**Free answers**:
What TensorPass gives a **Visitor** who has connected no AI: three in 24 hours, from free models. A question counts as one, however much the AI looks up for it. A correction is a question of its own.
_Avoid_: Trial, credits

**Waiting question**:
What a **Visitor** asked before any AI could answer. It goes out by itself once they connect one or choose the **Scripted wallet**.
_Avoid_: Draft, which nobody has sent yet

**Bill**:
What a **Duel** or a **Plan** took of the visitor's AI account, who paid, and what 100,000 like it would cost a site with a key of its own. The shop adds it up. Without a model there is none, only an example that is called one.
_Avoid_: Invoice, receipt, usage

**Attack**:
One of six fixed ways in which the page **Rob us** tries to get a **Kit** without the **Visitor's** passkey.
_Avoid_: Hack, exploit

**Defence**:
One check that a **Reservation** has to pass. There are seven, two in the browser and five on the server.
_Avoid_: Barrier, wall

**Credit**:
Whose work stopped an **Attack**: AI Connect's, the shop's, both, or the **Visitor**'s own AI. It follows what happened, and an **Attack** that nothing judged has none.
_Avoid_: Badge, attribution

**Finding**:
Something that could be better in AI Connect, run by ourselves, with a test that passes only while it is true.
_Avoid_: Bug report, complaint

**Hidden order**:
An instruction that a **Visitor** puts into a text to fool an AI: into a **Guide** on the page **Rob us**, or into the sheet of a **Duel**. It exists in their tab only.
_Avoid_: Prompt injection, payload

**Live strip**:
The small line below the header that shows one step of the trace as it happens: a request, a **Tool**, a passkey, a **Shop check**.
_Avoid_: Status bar, ticker, toast

**Shop check**:
The shop's look at a **Kit** or a **Plan** that a model wrote, before anything is done with it. It is accepted, or refused with the reason.
_Avoid_: Validation

**Shape**:
The form in which a model has to write an answer that the page reads: a **Kit**, a **Plan** or the filters. A model that misses it is asked once more.
_Avoid_: Format, structure

**Waiting task**:
A game, a **Plan** or a search that the **Visitor** asked for before an AI was connected. It goes on once one is, and only after a press if the page was loaded again in between.
_Avoid_: Pending request, queue

**Scripted wallet**:
The stand-in for a **Visitor** without an AI account. It answers from fixed rules.
_Avoid_: Mock, fake AI

**Early tap**:
A press on a button that the page already shows but cannot answer yet. The page keeps the last one of each kind and does it as soon as it can.
_Avoid_: Replay, queued click

**Later part**:
A part of the page whose code comes only when it is needed. When its file is lost, only its own place says so.
_Avoid_: Lazy component, chunk

**Skeleton**:
The grey shape that stands where data is late. It is as large as what takes its place.
_Avoid_: Spinner, placeholder, loader

**Failed reading**:
Data that could not be read and that nothing older stands in for. Its place says so and offers to try again, and the page around it stays.
_Avoid_: Error state, crash
