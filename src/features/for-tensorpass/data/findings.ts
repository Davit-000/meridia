type Finding = Readonly<{
  title: string;
  happens: string;
  reproduce: string;
  suggestion: string;
  /** The test that shows it, by its path from the root of the repository. */
  test: string;
}>;

/** The version and the commit of AI Connect that the findings were run on. */
export const FOUND_ON = {
  version: '0.1.26',
  commit: '9d8e164',
  date: '24 December 2026',
} as const;

/**
 * What could be better in AI Connect. Each one has a test that passes only as
 * long as it is true, so an upgrade that solves one says so.
 */
export const FINDINGS: ReadonlyArray<Finding> = [
  {
    title: 'The model never learns what the second person decided',
    happens:
      'With useAiChat, the card shows the decision, but the model still reads “This action is waiting for approval”. If the visitor asks what came of it, that is all it knows.',
    reproduce:
      'let cosignOutcome return refused, ask another question and look at the messages of that request.',
    suggestion:
      'when the card settles, put the outcome in place of that tool result.',
    test: 'tests/browser/ai-connect-findings.spec.ts',
  },
  {
    title: 'A chat can’t show what it used',
    happens:
      'session.chat returns the tokens of a request, so I can show them for the planner. A turn of useAiChat has none, so I can’t for the assistant.',
    reproduce:
      'use a session that returns usage and look at the turn. runConversation leaves it out too, but there I can wrap the session.',
    suggestion: 'put the sum of a turn’s requests on the turn.',
    test: 'tests/ai-connect-findings.test.ts',
  },
  {
    title: 'The last step of a run can’t ask for JSON',
    happens:
      'runConversation takes no request options, so structured data at the end costs one more request. With 3 free answers, that one counts.',
    reproduce:
      'pass options with a responseFormat. TypeScript refuses them, and the session never gets them.',
    suggestion:
      'an option for the last step, or an example in the docs of wrapping the session, which is what I do.',
    test: 'tests/ai-connect-findings.test.ts',
  },
];
