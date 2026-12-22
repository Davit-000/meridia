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

**Trip**:
What a **Visitor** describes to have a **Kit** planned: where they go, for how long, and the limits on price and weight.
_Avoid_: Journey, project

**Plan**:
A **Kit** that an AI proposes for a **Trip**, with its reasons, once the shop has checked it. A brief plan takes three requests at most.
_Avoid_: Suggestion, recommendation

**Lookup**:
One call of a reading **Tool** while a **Plan** is made. The chart shows what it returned.

**Chart**:
The drawing of a coast with each **Instrument** where it is used.
_Avoid_: Map

**Free answers**:
What TensorPass gives a **Visitor** who has connected no AI: three in 24 hours, from free models.
_Avoid_: Trial, credits

**Scripted wallet**:
The stand-in for a **Visitor** without an AI account. It answers from fixed rules.
_Avoid_: Mock, fake AI
