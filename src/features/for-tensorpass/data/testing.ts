/** Counted on this day. Count again when this page is changed. */
export const COUNTED_ON = '24 December 2026';

export const TESTED: ReadonlyArray<string> = [
  'More than 370 tests of the code and of the server, with a real database.',
  'More than 160 tests in Chromium, on the builds for Node and for Cloudflare.',
];

/** Take a line out once it has been tried, and say above what came of it. */
export const NOT_TESTED: ReadonlyArray<string> = [
  'A real AI account. Scripts stand in for the model, so the tests don’t show how a real one follows the prompts or resists a hidden order.',
  'A real phone. The tests use Chromium in the size of a phone and a virtual passkey device.',
  'Safari and Firefox.',
  'How TensorPass counts free answers. I count each request as one.',
];
