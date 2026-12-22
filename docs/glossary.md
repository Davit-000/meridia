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

**Scripted wallet**:
The stand-in for a **Visitor** without an AI account. It answers from fixed rules.
_Avoid_: Mock, fake AI
