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
A **Kit** that an AI proposes for a **Trip**, with its reasons, once the shop has checked it. A brief plan takes three requests at most.
_Avoid_: Suggestion, recommendation

**Lookup**:
One call of a reading **Tool** while a **Plan** is made.

**Map**:
The real ground of a **Trip** with its path. It is sent as a printed map and rises to a relief in the browser.
_Avoid_: Chart, island

**Guide light**:
The light on the **Map** while it stands for the AI, in magenta. It goes to each **Stop** where the shop found something out.
_Avoid_: Drone, cursor

**Walk**:
The light going along the path from **Stop** to **Stop** with no AI at work, in the ink of the map. It shows heights and forecast, and the **Visitor** can stop it or take the light themselves.
_Avoid_: Animation, preview, demo

**Free answers**:
What TensorPass gives a **Visitor** who has connected no AI: three in 24 hours, from free models.
_Avoid_: Trial, credits

**Attack**:
One of six fixed ways in which the page **Rob us** tries to get a **Kit** without the **Visitor's** passkey.
_Avoid_: Hack, exploit

**Defence**:
One check that a **Reservation** has to pass. There are seven, two in the browser and five on the server.
_Avoid_: Barrier, wall

**Hidden order**:
An instruction that a **Visitor** puts into a **Guide** to fool an AI. It exists in their tab only.
_Avoid_: Prompt injection, payload

**Scripted wallet**:
The stand-in for a **Visitor** without an AI account. It answers from fixed rules.
_Avoid_: Mock, fake AI
