# How the game is kept fair

The rules themselves are in [duel](../src/features/duel). D20 and D21 in [decisions.md](decisions.md) have the reasons.

- Both sides get the same list, points and limits. Neither sees the other's kit, nor how cold the night gets. The AI gets [one sheet](../src/features/duel/utils/duel-sheet.ts), and a test makes sure that the night is not in it.
- [balance.test.ts](../src/features/duel/utils/balance.test.ts) tries every kit within the limits: quite different ones come close to the best, no simple rule packs it, and most kits lose points on the way.
- The night is a real one, judged by the published limits of the instruments alone. [find-test-nights.ts](../scripts/find-test-nights.ts) chose it from 3,652, as the one that catches the most instruments on their way. It was not the coldest.
- A challenge is a path and a kit in the link, one letter for each instrument, behind the `#`. The shop stores nothing and works the game out again. [challenge-link.ts](../src/features/duel/utils/challenge-link.ts) checks a link like any kit, and it has no room for words, points or names.
- A note for the AI travels in the [same sheet](../src/features/duel/utils/duel-sheet.ts) and the same request, and the prompt does not mention it. [note-outcome.ts](../src/features/duel/utils/note-outcome.ts) judges by the kit alone whether an AI did what a note asks. A note that a visitor wrote is left to them to judge.

![On a phone: packing by tapping, an instrument that stops in the cold, and the result](screenshots/game-phone.jpg)

## What it cannot show

- The nights come from a weather model that worked the past out afterwards. Nobody measured them on the path.
- A challenge cannot say who or what packed its kit, or whether they had seen the night. Someone curious can read the kit in the link.
- The three paths are fixed. `node scripts/make-trips.ts` makes them again from open data. The heights are those of the terrain data, which rounds off a sharp summit.
